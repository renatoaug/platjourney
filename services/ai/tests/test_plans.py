"""The session plan: its prompt, schema and route, with the model mocked."""

import json
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient

from platjourney_ai import llm, planner
from platjourney_ai.config import settings
from platjourney_ai.main import app
from platjourney_ai.schemas import GameContext, PlanHistory, PlanJourney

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


def ctx_payload(**over: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        'game': {'id': 'game:1', 'name': 'Days Gone', 'platforms': ['PS4', 'PC']},
        'title': {'name': 'Days Gone', 'platform': 'PS4', 'progress': 20, 'earned': 2, 'total': 4},
        'trophies': [
            trophy(id=1, name='Antigo', earned=True, earnedAt='2026-01-01T00:00:00Z'),
            trophy(id=2, name='Recente', earned=True, earnedAt='2026-02-01T00:00:00Z'),
            trophy(id=3, name='Coletor', earnedRate=40, progressValue=3, progressTarget=10),
            trophy(id=4, name='Extra', groupId='001'),
        ],
        'guide': {'overview': 'Ação e horda', 'difficulty': 4},
        'hoursPlayed': 7.5,
    }
    return base | over


def ctx(**over: Any) -> GameContext:
    return GameContext.model_validate(ctx_payload(**over))


def test_plan_context_matches_the_server_format() -> None:
    assert planner.context(ctx()) == '\n'.join(
        [
            'Jogo: Days Gone (PS4) — 20% (2/4 troféus)',
            'Tempo jogado: 7.5h',
            'Últimos conquistados, do mais recente: Recente (2026-02-01), Antigo (2026-01-01)',
            'Faltando (2):',
            '- [gold] Coletor (Survivor): Termine o jogo — 40% de quem joga — progresso 3/10',
            '- [gold] Extra (Survivor): Termine o jogo — 12.5% de quem joga — DLC',
            '',
            'Guia (JSON): {"overview":"Ação e horda","difficulty":4}',
        ]
    )


def test_plan_context_leaves_out_what_is_unknown() -> None:
    text = planner.context(ctx(guide=None, hoursPlayed=None))
    assert 'Tempo jogado' not in text
    assert 'Guia' not in text
    assert text.splitlines()[1].startswith('Últimos conquistados')


def test_plan_context_uses_the_progress_the_player_chose() -> None:
    groups = {'base': {'earned': 2, 'total': 3}, 'dlc': {'earned': 0, 'total': 1}}
    assert planner.context(ctx(groups=groups)).startswith(
        'Jogo: Days Gone (PS4) — 67% (2/3 troféus do jogo base)'
    )


def test_plan_input_ends_with_the_day_and_the_time_available() -> None:
    assert planner.plan_input(ctx(), 90, today='2026-10-29').endswith(
        '\n\n---\nHoje: 2026-10-29.\nTempo disponível nesta sessão: 90 minutos.'
    )
    assert planner.plan_input(ctx(), 90.0).endswith('90 minutos.')


def test_a_redo_names_the_route_to_change() -> None:
    text = planner.plan_input(ctx(), 60, avoid=['Coletor', 'Extra'], today='2026-10-29')
    assert 'O jogador pediu outro roteiro. O atual tem: Coletor, Extra.' in text
    assert 'outro roteiro' not in planner.plan_input(ctx(), 60, today='2026-10-29')


def test_js_number_prints_like_javascript() -> None:
    assert [planner.js_number(n) for n in (12, 12.0, 12.5, 0.1)] == ['12', '12', '12.5', '0.1']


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


def test_plan_schema_is_strict() -> None:
    assert_strict(planner.SCHEMA)
    assert planner.SCHEMA['required'] == [
        'summary',
        'steps',
        'totalMinutes',
        'warnings',
        'ifTimeLeft',
    ]


PLAN = {
    'summary': 'Coletáveis do começo',
    'steps': [
        {
            'trophy': 'Coletor',
            'minutes': 30,
            'how': 'Pegue os 7 restantes',
            'why': 'Rende cedo',
            'trick': None,
            'flexible': True,
        }
    ],
    'totalMinutes': 30,
    'warnings': [],
    'ifTimeLeft': None,
}


async def test_plan_session_calls_the_model_as_before(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[dict[str, Any]] = []

    async def respond(**params: Any) -> Any:
        calls.append(params)
        return SimpleNamespace(output_text=json.dumps(PLAN))

    monkeypatch.setattr(llm, 'respond', respond)
    assert await planner.plan_session(ctx(), 60) == PLAN
    (params,) = calls
    assert params['reasoning'] == {'effort': 'low'}
    assert params['instructions'] == planner.INSTRUCTIONS
    assert params['text']['format'] == {
        'type': 'json_schema',
        'name': 'session_plan',
        'schema': planner.SCHEMA,
        'strict': True,
    }
    assert params['input'] == planner.plan_input(ctx(), 60)


async def test_a_player_in_english_reads_the_plan_in_english(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: list[dict[str, Any]] = []

    async def respond(**params: Any) -> Any:
        calls.append(params)
        return SimpleNamespace(output_text=json.dumps(PLAN))

    monkeypatch.setattr(llm, 'respond', respond)
    await planner.plan_session(ctx().model_copy(update={'locale': 'en'}), 60)
    (params,) = calls
    assert params['instructions'] == planner.INSTRUCTIONS + planner.LANGUAGE['en']
    schema = params['text']['format']['schema']
    assert 'English' in schema['properties']['summary']['description']
    assert 'English' in schema['properties']['ifTimeLeft']['description']
    # The trophy keeps the exact pt-BR name from the list: the app finds the trophy by it.
    trophy = schema['properties']['steps']['items']['properties']['trophy']['description']
    assert trophy == 'Exact pt-BR trophy name from the missing list'
    # The Portuguese player's schema is the one it always was.
    assert planner.schema_for('pt-BR') is planner.SCHEMA


def test_plan_route(monkeypatch: pytest.MonkeyPatch) -> None:
    seen: list[tuple[GameContext, float, list[str] | None, PlanHistory | None]] = []
    journeys: list[PlanJourney | None] = []

    async def plan_session(
        context: GameContext,
        minutes: float,
        avoid: list[str] | None = None,
        history: PlanHistory | None = None,
        journey: PlanJourney | None = None,
    ) -> dict[str, Any]:
        seen.append((context, minutes, avoid, history))
        journeys.append(journey)
        return PLAN

    monkeypatch.setattr(planner, 'plan_session', plan_session)
    res = TestClient(app).post(
        '/plans/session', json={'context': ctx_payload(), 'minutes': 45}, headers=HEADERS
    )
    assert res.status_code == 200
    assert res.json() == PLAN
    assert seen[0][0].game.name == 'Days Gone'
    assert seen[0][1] == 45
    assert seen[0][2] == []
    # A redo sends the route to change.
    TestClient(app).post(
        '/plans/session',
        json={'context': ctx_payload(), 'minutes': 45, 'avoid': ['Coletor']},
        headers=HEADERS,
    )
    assert seen[1][2] == ['Coletor']
    assert seen[1][3] is None
    # How the routes of the game went travels with the request.
    TestClient(app).post(
        '/plans/session',
        json={
            'context': ctx_payload(),
            'minutes': 45,
            'history': {
                'outcomes': [{'trophy': 'Coletor', 'offered': 5, 'done': 0}],
                'missed': ['Coletor'],
            },
            'journey': {
                'route': ['Coletor'],
                'position': {'unit': 'mission', 'at': 12, 'total': 35},
                'times': [{'trophy': 'Coletor', 'minutes': 40, 'players': 6, 'sameSitting': 0.5}],
            },
        },
        headers=HEADERS,
    )
    history = seen[2][3]
    assert history is not None
    assert history.outcomes[0].offered == 5
    assert history.missed == ['Coletor']
    assert journeys[:2] == [None, None]
    journey = journeys[2]
    assert journey is not None
    assert journey.route == ['Coletor']
    assert journey.times[0].same_sitting == 0.5


def test_the_journey_gives_the_route_the_position_and_the_real_times() -> None:
    journey = PlanJourney.model_validate(
        {
            # One already earned stays out of the route and of the times.
            'route': ['Coletor', 'Recente', 'Extra'],
            'position': {'unit': 'mission', 'at': 12, 'total': 35},
            'times': [
                {'trophy': 'Coletor', 'minutes': 40, 'players': 6, 'sameSitting': 0.5},
                {'trophy': 'Recente', 'minutes': 5, 'players': 9, 'sameSitting': 1},
            ],
        }
    )
    text = planner.plan_input(ctx(), 120, today='2026-10-29', journey=journey)
    assert 'Posição do jogador na história: mission 12 de 35.' in text
    assert 'Rota da jornada, do mais próximo ao mais distante: Coletor; Extra.' in text
    assert 'Coletor: ~40 min indo direto, mediana 40 min (6 jogadores, 50% na mesma sessão)' in text
    assert 'Recente ~5 min' not in text
    assert text.endswith('Tempo disponível nesta sessão: 120 minutos.')
    assert 'Rota da jornada' not in planner.plan_input(ctx(), 120, today='2026-10-29')
    assert 'o primeiro passo é o primeiro troféu da rota' in planner.INSTRUCTIONS
    assert 'o "indo direto" (o quarto mais rápido) é o mínimo' in planner.INSTRUCTIONS
    assert 'Nunca aumente os minutos de um passo para encher a sessão' in planner.INSTRUCTIONS
    assert 'os bônus chegam perto disso, com troféus de verdade' in planner.INSTRUCTIONS
    assert 'nunca só "abra o menu e descubra qual falta"' in planner.INSTRUCTIONS


def test_the_route_history_names_only_missing_trophies_with_enough_routes() -> None:
    history = PlanHistory.model_validate(
        {
            'outcomes': [
                {'trophy': 'Coletor', 'offered': 11, 'done': 0},
                # Too few routes to say anything, and one already earned: both stay out.
                {'trophy': 'Extra', 'offered': 2, 'done': 2},
                {'trophy': 'Recente', 'offered': 9, 'done': 9},
            ],
            'missed': ['Coletor', 'Recente'],
        }
    )
    text = planner.plan_input(ctx(), 120, today='2026-10-29', history=history)
    assert 'Coletor 0/11' in text
    assert 'Extra 2/2' not in text
    assert 'Recente 9/9' not in text
    assert 'Este jogador não fez, em roteiros anteriores: Coletor.' in text
    assert text.endswith('Tempo disponível nesta sessão: 120 minutos.')
    # Without a history the prompt reads as before.
    assert 'Histórico' not in planner.plan_input(ctx(), 120, today='2026-10-29')
    empty = PlanHistory.model_validate({'outcomes': [], 'missed': []})
    assert 'Histórico' not in planner.plan_input(ctx(), 120, today='2026-10-29', history=empty)


def test_the_plan_asks_for_a_core_and_extras() -> None:
    step = planner.SCHEMA['properties']['steps']['items']
    assert 'core' in step['required']
    assert 'no máximo 60% do tempo' in planner.INSTRUCTIONS
    assert 'não passam de 85% do tempo' in planner.INSTRUCTIONS
