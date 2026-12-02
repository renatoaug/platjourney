"""The guide research: its prompt, schema and route, with the model mocked."""

import json
from typing import Any

import pytest
from fastapi.testclient import TestClient

from platjourney_ai import guide, llm
from platjourney_ai.config import settings
from platjourney_ai.main import app
from platjourney_ai.schemas import Game, Trophy

HEADERS = {'x-internal-token': settings.ai_token}


def trophy(**over: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        'id': 1,
        'name': 'Sobrevivente',
        'detail': 'Termine o jogo',
        'nameEn': 'Survivor',
        'detailEn': 'Finish the game',
        'type': 'gold',
        'earnedRate': 12.5,
        'earned': False,
        'groupId': 'default',
    }
    return base | over


def assert_strict(schema: dict[str, Any]) -> None:
    """What OpenAI's strict structured outputs demand of every object."""
    types = schema.get('type')
    if types == 'object' or (isinstance(types, list) and 'object' in types):
        assert schema['additionalProperties'] is False
        assert set(schema['required']) == set(schema['properties'])
    for sub in schema.get('properties', {}).values():
        assert_strict(sub)
    if 'items' in schema:
        assert_strict(schema['items'])


GAME = Game.model_validate({'id': 'game:2', 'name': 'Far Cry 3', 'platforms': ['PC', 'PS3', 'PS4']})


def test_trophy_list_is_in_english_like_the_guide() -> None:
    trophies = [Trophy.model_validate(trophy()), Trophy.model_validate(trophy(type='platinum'))]
    assert guide.trophy_list(trophies) == (
        '- [gold] Survivor: Finish the game\n- [platinum] Survivor: Finish the game'
    )


def test_guide_prompt_with_the_trophy_list() -> None:
    trophies = [Trophy.model_validate(trophy())]
    edition = guide.Edition(name='Far Cry 3 Classic Edition', platform='PS4')
    instructions, input = guide.prompt(GAME, trophies, edition)
    assert instructions == f'{guide.INSTRUCTIONS} Use only trophy names from the provided list.'
    assert input == (
        'Game: Far Cry 3 Classic Edition (PS4 trophy list)\n\nTrophy list:\n'
        '- [gold] Survivor: Finish the game'
    )


def test_guide_prompt_by_name_uses_the_catalog_platforms() -> None:
    instructions, input = guide.prompt(GAME, None, None)
    assert instructions.startswith(guide.INSTRUCTIONS)
    assert 'official English trophy names' in instructions
    assert input == 'Game: Far Cry 3 (PS3/PS4)'


def test_guide_prompt_falls_back_to_playstation() -> None:
    game = Game.model_validate({'id': 'game:3', 'name': 'X', 'platforms': ['PC']})
    assert guide.prompt(game, None, None)[1] == 'Game: X (PlayStation)'


def test_guide_prompt_with_an_empty_list_still_counts_as_a_list() -> None:
    assert 'Trophy list:' in guide.prompt(GAME, [], None)[1]


def test_guide_schema_is_strict() -> None:
    assert_strict(guide.SCHEMA)
    assert len(guide.SCHEMA['required']) == 23
    assert guide.SCHEMA['properties']['easiest']['type'] == ['object', 'null']


async def test_research_calls_research_json(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[tuple[str, str, str, dict[str, Any]]] = []

    async def research_json(name: str, instructions: str, input: str, schema: Any) -> Any:
        calls.append((name, instructions, input, schema))
        return {'difficulty': 3}

    monkeypatch.setattr(llm, 'research_json', research_json)
    # A guide with no text to translate needs no translation call.
    assert await guide.research(GAME) == {
        'guide': {'difficulty': 3},
        'translation': {'difficulty': 3},
    }
    assert calls == [('platinum_guide', *guide.prompt(GAME, None, None), guide.SCHEMA)]
    assert 'written in English' in guide.INSTRUCTIONS


def test_guide_route(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[tuple[str, str, str]] = []

    async def research_json(name: str, instructions: str, input: str, schema: Any) -> Any:
        calls.append((name, instructions, input))
        return {'difficulty': 3}

    monkeypatch.setattr(llm, 'research_json', research_json)
    res = TestClient(app).post(
        '/guides/research',
        json={
            'game': {**GAME.model_dump(by_alias=True), 'slug': 'far-cry-3'},
            'trophies': [trophy()],
            'edition': {'name': 'Far Cry 3', 'platform': 'PS3'},
        },
        headers=HEADERS,
    )
    assert res.status_code == 200
    assert res.json() == {'guide': {'difficulty': 3}, 'translation': {'difficulty': 3}}
    assert calls[0][2].startswith('Game: Far Cry 3 (PS3 trophy list)')


def test_guide_route_without_a_trophy_list(monkeypatch: pytest.MonkeyPatch) -> None:
    inputs: list[str] = []

    async def research_json(name: str, instructions: str, input: str, schema: Any) -> Any:
        inputs.append(input)
        return {}

    monkeypatch.setattr(llm, 'research_json', research_json)
    res = TestClient(app).post(
        '/guides/research',
        json={'game': GAME.model_dump(by_alias=True), 'trophies': None, 'edition': None},
        headers=HEADERS,
    )
    assert res.status_code == 200
    assert inputs == ['Game: Far Cry 3 (PS3/PS4)']


ENGLISH: dict[str, Any] = {
    'difficulty': 3,
    'overview': 'Beat the **Hunter** on Hard.',
    'missables': [{'trophy': 'Survivor', 'when': 'Act 2', 'how': 'Save **Liza**.\nThen leave.'}],
    'roadmap': [{'phase': 'Story', 'goal': 'Finish it.', 'trophies': ['Survivor', 'Unknown']}],
    'tricks': [{'trophy': 'Survivor', 'trick': 'Run.', 'source': 'PowerPyx'}],
    'sources': ['PowerPyx'],
}


async def test_the_translation_keeps_trophies_and_sites_and_maps_names(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    sent: list[dict[str, Any]] = []

    async def answer_json(name: str, instructions: str, input: str, schema: Any) -> Any:
        data = json.loads(input)
        sent.append(data)
        pt = {
            'overview': 'Vença o **Caçador** no Difícil.',
            'missables.0.when': 'Ato 2',
            'missables.0.how': 'Salve a **Liza**.\nDepois saia.',
            'roadmap.0.phase': 'História',
            'roadmap.0.goal': 'Termine.',
            'tricks.0.trick': 'Corra.',
        }
        return {'strings': [{'path': s['path'], 'text': pt[s['path']]} for s in data['strings']]}

    monkeypatch.setattr(llm, 'answer_json', answer_json)
    pt = await guide.translate(ENGLISH, [Trophy.model_validate(trophy())])
    # Only the text a player reads goes out; trophy names, sites and numbers do not.
    assert {s['path'] for s in sent[0]['strings']} == {
        'overview',
        'missables.0.when',
        'missables.0.how',
        'roadmap.0.phase',
        'roadmap.0.goal',
        'tricks.0.trick',
    }
    assert sent[0]['names'] == {'Survivor': 'Sobrevivente'}
    assert pt == {
        'difficulty': 3,
        'overview': 'Vença o **Caçador** no Difícil.',
        'missables': [
            {'trophy': 'Sobrevivente', 'when': 'Ato 2', 'how': 'Salve a **Liza**.\nDepois saia.'}
        ],
        'roadmap': [
            {'phase': 'História', 'goal': 'Termine.', 'trophies': ['Sobrevivente', 'Unknown']}
        ],
        'tricks': [{'trophy': 'Sobrevivente', 'trick': 'Corra.', 'source': 'PowerPyx'}],
        'sources': ['PowerPyx'],
    }
    # The English guide is left as it was.
    assert 'Survivor' in json.dumps(ENGLISH) and 'Sobrevivente' not in json.dumps(ENGLISH)


async def test_a_translation_that_loses_a_line_or_a_bold_name_is_dropped(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def condensed(name: str, instructions: str, input: str, schema: Any) -> Any:
        strings = json.loads(input)['strings']
        return {'strings': [{'path': s['path'], 'text': 'Resumo.'} for s in strings]}

    monkeypatch.setattr(llm, 'answer_json', condensed)
    assert await guide.translate(ENGLISH, None) is None

    async def missing(name: str, instructions: str, input: str, schema: Any) -> Any:
        return {'strings': []}

    monkeypatch.setattr(llm, 'answer_json', missing)
    assert await guide.translate(ENGLISH, None) is None


def test_the_translation_schema_is_strict() -> None:
    assert_strict(guide.TRANSLATION_SCHEMA)
