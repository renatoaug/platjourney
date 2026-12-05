"""The odds of each trophy popping this session, the plan the app picks from them and the
"what now" note for Nexo, with the decision model and the writing model mocked."""

import asyncio
import json
from types import SimpleNamespace
from typing import Any

import pytest

from platjourney_ai import llm, nexo, odds, planner
from platjourney_ai.config import settings
from platjourney_ai.costs import CostTag, current_tag
from platjourney_ai.schemas import GameContext, PlanHistory, PlanJourney, TrophyTime


def trophy(**over: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        'id': 1,
        'name': 'Um',
        'detail': 'Faça algo',
        'nameEn': 'One',
        'detailEn': 'Do something',
        'type': 'bronze',
        'earnedRate': 40,
        'earned': False,
        'groupId': 'default',
    }
    return base | over


GUIDE: dict[str, Any] = {
    'storyline': {'unit': 'mission', 'total': 10},
    'trophyPlaces': [
        {'trophy': 'Feito', 'from': 4},
        {'trophy': 'Perto', 'from': 5},
        {'trophy': 'Longe', 'from': 9},
        {'trophy': 'Contador', 'from': 2, 'to': 11},
    ],
    'trophyKinds': [{'trophy': 'Contador', 'kind': 'grind'}],
}


def ctx(**over: Any) -> GameContext:
    base: dict[str, Any] = {
        'game': {'id': 'game:1', 'name': 'Jogo'},
        'title': {'name': 'Jogo', 'platform': 'PS5', 'progress': 20, 'earned': 1, 'total': 6},
        'trophies': [
            trophy(id=1, name='Feito', nameEn='Done', earned=True, earnedAt='2026-11-29T10:00:00Z'),
            trophy(id=2, name='Perto', nameEn='Near'),
            trophy(id=3, name='Longe', nameEn='Far'),
            trophy(id=4, name='Contador', nameEn='Counter', progressValue=4, progressTarget=250),
            trophy(id=5, name='Extra', nameEn='Extra', groupId='001', hidden=True),
            trophy(id=6, name='Platina', nameEn='Platinum', type='platinum'),
        ],
        'guide': GUIDE,
    }
    return GameContext.model_validate(base | over)


def journey(**over: Any) -> PlanJourney:
    base: dict[str, Any] = {
        'route': ['Perto', 'Contador', 'Extra', 'Longe'],
        'position': {'unit': 'mission', 'at': 4, 'total': 10},
        'times': [{'trophy': 'Perto', 'minutes': 25, 'players': 4, 'sameSitting': 0.75}],
        'reach': [
            {'trophy': 'Perto', 'from': 5, 'expected': 5, 'keepsGoing': False},
            {'trophy': 'Longe', 'from': 9, 'expected': 9, 'keepsGoing': False},
            {'trophy': 'Contador', 'from': 2, 'expected': 11, 'keepsGoing': True},
            {'trophy': 'Extra', 'expected': 4, 'keepsGoing': False},
        ],
    }
    return PlanJourney.model_validate(base | over)


def answer(yes: float, spans: dict[str, float]) -> dict[str, Any]:
    return {'c': {'probabilities': {'yes': yes, 'no': 1 - yes}}, 'm': {'probabilities': spans}}


def decided(by_id: dict[int, dict[str, Any]]) -> Any:
    """A decision model that answers each trophy as given and records what it was asked."""
    asked: list[tuple[str, dict[str, Any]]] = []

    async def decide(state: str, questions: dict[str, Any]) -> dict[str, Any]:
        asked.append((state, questions))
        out: dict[str, Any] = {}
        for key in questions:
            given = by_id.get(int(key[1:]))
            if given:
                out[key] = given[key[0]]
        return out

    return decide, asked


@pytest.fixture
def decision_on(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, 'typesafe_api_key', 'key')


def test_only_trophies_within_reach_are_asked_about_nearest_first() -> None:
    names = [t.name for t in odds.reachable(ctx(), journey())]
    # "Longe" opens at mission 9 and the player is at 4: not this session. The add-on and a hidden
    # trophy count like any other; the platinum and what is earned never do.
    assert names == ['Perto', 'Contador', 'Extra']


def test_without_a_known_place_or_in_free_order_every_open_trophy_is_in_reach() -> None:
    assert len(odds.reachable(ctx(), journey(position=None))) == 4
    free = {**GUIDE, 'storyline': {'unit': 'mission', 'total': 10, 'order': 'free'}}
    assert len(odds.reachable(ctx(guide=free), journey())) == 4
    assert len(odds.reachable(ctx(), None)) == 4


def test_the_state_says_where_the_player_is_and_what_they_earned_last() -> None:
    text = odds.state(ctx(), 60, journey())
    assert 'one session of 60 minutes' in text
    assert 'mission 4 of 10' in text
    assert 'newest first: Done.' in text
    assert 'mission 4: Done; mission 5: Near; mission 9: Far' in text


def test_each_trophy_carries_what_is_known_about_it() -> None:
    history = PlanHistory.model_validate(
        {'outcomes': [{'trophy': 'Contador', 'offered': 5, 'done': 0}]}
    )
    c = ctx()
    counter = next(t for t in c.trophies if t.name == 'Contador')
    text = odds.facts(counter, c, journey(), history)
    assert 'Progress: 4 of 250.' in text
    assert 'first be worked on at mission 2' in text
    assert 'expects it around mission 11' in text
    assert 'keeps going over time' in text
    assert 'long grind' in text
    assert 'earned 0 of 5 times' in text
    near = next(t for t in c.trophies if t.name == 'Perto')
    assert 'a median of 25' in odds.facts(near, c, journey(), None)


def test_answers_become_chances_and_minutes_with_real_times_as_a_floor() -> None:
    c = ctx()
    asked = odds.reachable(c, journey())
    found = odds.read(
        asked,
        {
            'c2': {'probabilities': {'yes': 0.8, 'no': 0.2}},
            'm2': {'probabilities': {'10': 1.0}},
            'c4': {'probabilities': {'yes': 0.05, 'no': 0.95}},
            'm4': {'probabilities': {'360': 1.0}},
            # No time answer: left out.
            'c5': {'probabilities': {'yes': 0.9, 'no': 0.1}},
        },
        journey(),
    )
    # Players took 25 minutes for "Perto": the model's 10 do not go below that.
    assert [(o.trophy, o.chance, o.minutes) for o in found] == [
        ('Perto', 0.8, 25),
        ('Contador', 0.05, 360),
    ]


def test_the_minutes_are_the_median_span_not_the_mean() -> None:
    # Mostly quick, with a small chance of a long run: the mean would be 76 minutes.
    assert odds.median_span({'10': 0.4, '22': 0.3, '360': 0.3}) == 22
    assert odds.median_span({'10': 0.2, '360': 0.8}) == 360
    assert odds.median_span({'45': 1.0}) == 45
    assert odds.median_span({}) == 45


def o(name: str, chance: float, minutes: int, order: int) -> odds.Odds:
    return odds.Odds(trophy=name, chance=chance, minutes=minutes, order=order)


def test_the_core_is_the_likeliest_within_sixty_percent_in_the_journeys_order() -> None:
    found = [
        o('História', 0.9, 30, 0),
        o('Grind', 0.1, 300, 1),
        o('Rápido', 0.85, 10, 2),
        o('Médio', 0.6, 30, 3),
        o('Talvez', 0.35, 20, 4),
    ]
    picks = odds.choose(found, 120)
    # Core: 0.9 (30) and 0.85 (10), then 0.6 (30) still fits in 72 minutes. Extra: "Talvez" fits in
    # 102. The grind never goes in. Each group keeps the journey's order.
    assert [(p.odds.trophy, p.core) for p in picks] == [
        ('História', True),
        ('Rápido', True),
        ('Médio', True),
        ('Talvez', False),
    ]


def test_a_short_session_promises_one_step() -> None:
    short = odds.choose([o('A', 0.9, 10, 1), o('B', 0.8, 5, 0)], 30)
    assert [(p.odds.trophy, p.core) for p in short] == [('A', True), ('B', False)]


def test_every_candidate_goes_through_the_time_and_chance_filters() -> None:
    # The likeliest takes 90 minutes: in 30 it is not promised, and the 10-minute one that fits is.
    picks = odds.choose([o('Longo', 0.9, 90, 0), o('Curto', 0.7, 10, 1)], 30)
    assert [(p.odds.trophy, p.core) for p in picks] == [('Curto', True)]


def test_when_nothing_is_likely_and_short_enough_there_is_no_plan_and_a_time_that_would_do() -> (
    None
):
    unlikely = [o('A', 0.2, 20, 0), o('B', 0.1, 10, 1)]
    assert odds.choose(unlikely, 60) == []
    assert odds.fits_in(unlikely) is None
    long = [o('Longo', 0.9, 50, 0)]
    assert odds.choose(long, 30) == []
    # 50 minutes fit within 60% of 2 hours, not of 1.
    assert odds.fits_in(long) == 120


def test_what_now_keeps_only_what_fits_the_session_however_likely() -> None:
    found = [o('Longo', 0.95, 90, 0), o('Curto', 0.6, 10, 1), o('Médio', 0.6, 40, 2)]
    # In an hour, the 90-minute trophy is not "now", likely as it is.
    assert [x.trophy for x in odds.likeliest(found, 60)] == ['Curto', 'Médio']
    assert odds.likeliest([o('Longo', 0.95, 90, 0)], 60) == []


def test_a_trophy_below_an_even_chance_is_never_promised() -> None:
    picks = odds.choose([o('Certo', 0.9, 10, 0), o('Incerto', 0.45, 10, 1)], 120)
    assert [(p.odds.trophy, p.core) for p in picks] == [('Certo', True), ('Incerto', False)]


async def test_session_odds_asks_in_batches_against_one_state(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, asked = decided(
        {
            2: answer(0.8, {'22': 1.0}),
            4: answer(0.05, {'360': 1.0}),
            5: answer(0.6, {'45': 1.0}),
        }
    )
    monkeypatch.setattr(llm, 'decide', decide)
    monkeypatch.setattr(odds, 'BATCH', 4)
    found = await odds.session_odds(ctx(), 90, journey())
    # Three trophies, two questions each, four per call: two calls with the same state.
    assert len(asked) == 2 and asked[0][0] == asked[1][0]
    assert sorted(k for _, q in asked for k in q) == ['c2', 'c4', 'c5', 'm2', 'm4', 'm5']
    assert [(x.trophy, x.chance, x.minutes) for x in found] == [
        ('Perto', 0.8, 25),
        ('Contador', 0.05, 360),
        ('Extra', 0.6, 45),
    ]


async def test_without_a_key_or_when_the_model_fails_there_are_no_odds(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fail(*_args: Any) -> Any:
        raise RuntimeError('down')

    monkeypatch.setattr(llm, 'decide', fail)
    assert await odds.session_odds(ctx(), 60, journey()) == []
    monkeypatch.setattr(settings, 'typesafe_api_key', 'key')
    assert await odds.session_odds(ctx(), 60, journey()) == []

    async def slow(*_args: Any) -> Any:
        await asyncio.sleep(1)

    monkeypatch.setattr(llm, 'decide', slow)
    monkeypatch.setattr(odds, 'WAIT_SECONDS', 0.01)
    assert await odds.session_odds(ctx(), 60, journey()) == []


WRITTEN = {
    'summary': 'Sessão',
    'steps': [
        {
            'trophy': 'Perto',
            'minutes': 5,
            'how': 'Vá até a missão 5.',
            'why': 'É o próximo.',
            'trick': None,
            'flexible': False,
            'earns': False,
            'core': False,
        },
        # Not chosen: the app drops it whatever the model says.
        {
            'trophy': 'Contador',
            'minutes': 60,
            'how': 'Faça manobras.',
            'why': 'Avança.',
            'trick': None,
            'flexible': True,
            'earns': False,
            'core': True,
        },
    ],
    'totalMinutes': 65,
    'warnings': [],
    'ifTimeLeft': None,
}


async def test_the_plan_is_the_apps_choice_and_the_model_only_writes_it(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, _ = decided(
        {
            2: answer(0.8, {'22': 1.0}),
            4: answer(0.05, {'360': 1.0}),
            5: answer(0.6, {'10': 1.0}),
        }
    )
    sent: dict[str, Any] = {}

    async def respond(**params: Any) -> Any:
        sent.update(params)
        return SimpleNamespace(output_text=json.dumps(WRITTEN))

    monkeypatch.setattr(llm, 'decide', decide)
    monkeypatch.setattr(llm, 'respond', respond)
    plan = await planner.plan_session(ctx(), 90, journey=journey())
    assert 'Roteiro escolhido pelo app' in sent['input']
    assert '1. Perto: núcleo, ~25 min, 80% de chance de sair nesta sessão' in sent['input']
    assert '2. Extra: núcleo, ~10 min, 60% de chance' in sent['input']
    assert 'Contador' not in sent['input'].split('Roteiro escolhido pelo app')[1]
    assert [
        (s['trophy'], s['core'], s['minutes'], s['earns'], s['chance']) for s in plan['steps']
    ] == [('Perto', True, 25, True, 0.8), ('Extra', True, 10, True, 0.6)]
    # The model's text stays; a step it left out gets the trophy's own description.
    assert plan['steps'][0]['how'] == 'Vá até a missão 5.'
    assert plan['steps'][1]['how'] == 'Faça algo'
    assert plan['totalMinutes'] == 35


def test_with_nothing_to_promise_the_session_moves_the_nearest_long_trophies_forward() -> None:
    found = [o('Contador', 0.05, 360, 0), o('Perto', 0.8, 90, 1), o('Incerto', 0.2, 10, 2)]
    assert odds.choose(found, 60) == []
    # The nearest to popping first; the short and unlikely one is not progress.
    picks = odds.progress(found, 60)
    assert [(p.odds.trophy, p.core, p.spend) for p in picks] == [
        ('Perto', True, 36),
        ('Contador', False, 15),
    ]
    # A short session, or a single long trophy, gets one step with 85% of the time.
    assert [(p.odds.trophy, p.spend) for p in odds.progress(found, 30)] == [('Perto', 25)]
    assert [(p.odds.trophy, p.spend) for p in odds.progress(found[:1], 60)] == [('Contador', 51)]
    # Only short, unlikely trophies: nothing to move forward.
    assert odds.progress([o('Incerto', 0.2, 10, 0)], 60) == []


async def test_with_odds_and_nothing_to_promise_the_plan_is_a_progress_session(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, _ = decided({2: answer(0.8, {'90': 1.0}), 4: answer(0.05, {'360': 1.0})})
    sent: dict[str, Any] = {}

    async def respond(**params: Any) -> Any:
        sent.update(params)
        return SimpleNamespace(output_text=json.dumps(WRITTEN))

    monkeypatch.setattr(llm, 'decide', decide)
    monkeypatch.setattr(llm, 'respond', respond)
    plan = await planner.plan_session(ctx(), 30, journey=journey())
    chosen = sent['input'].split('Roteiro escolhido pelo app')[1]
    assert '1. Perto: núcleo, progresso: 25 min nesta sessão; o troféu leva ~90 min' in chosen
    assert 'chance' not in chosen
    assert 'Um passo de progresso é um troféu que não sai nesta sessão' in planner.INSTRUCTIONS
    assert 'registre 2 dos 5 veículos' in planner.INSTRUCTIONS
    (step,) = plan['steps']
    assert (step['trophy'], step['minutes'], step['core'], step['partial'], step['earns']) == (
        'Perto',
        25,
        True,
        True,
        False,
    )
    assert 'chance' not in step
    assert step['how'] == 'Vá até a missão 5.'
    assert plan['totalMinutes'] == 25
    # How long a session would need to promise a trophy, for the page to offer it.
    assert plan['fitsIn'] == 180


async def test_with_nothing_in_reach_to_move_forward_the_model_is_not_asked(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, _ = decided({2: answer(0.2, {'10': 1.0}), 4: answer(0.1, {'10': 1.0})})

    async def respond(**_params: Any) -> Any:
        raise AssertionError('no plan to write')

    monkeypatch.setattr(llm, 'decide', decide)
    monkeypatch.setattr(llm, 'respond', respond)
    # Both short (Perto's real time makes it 25 minutes) and unlikely: no session would help.
    plan = await planner.plan_session(ctx(), 60, journey=journey())
    assert plan['steps'] == [] and plan['fitsIn'] is None


async def test_the_odds_of_a_player_and_game_are_reused_for_a_longer_session(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, asked = decided({2: answer(0.8, {'90': 1.0}), 4: answer(0.05, {'360': 1.0})})
    monkeypatch.setattr(llm, 'decide', decide)
    monkeypatch.setattr(odds, 'cache', {})
    current_tag.set(CostTag(user='user:a', action='plan'))
    first = await odds.session_odds(ctx(), 30, journey())
    assert len(asked) == 1
    # "Build a 3-hour route" after nothing fit in 30 minutes: the same odds, no new call.
    assert await odds.session_odds(ctx(), 180, journey()) == first
    assert len(asked) == 1
    # A shorter session, another player, or a trophy earned since: asked again.
    await odds.session_odds(ctx(), 15, journey())
    assert len(asked) == 2
    current_tag.set(CostTag(user='user:b', action='plan'))
    await odds.session_odds(ctx(), 180, journey())
    assert len(asked) == 3
    current_tag.set(CostTag(user='user:a', action='plan'))
    moved = ctx()
    moved.trophies[3].progress_value = 5
    await odds.session_odds(moved, 180, journey())
    assert len(asked) == 4
    # After 10 minutes they are asked again.
    monkeypatch.setattr(odds, 'CACHE_SECONDS', 0)
    await odds.session_odds(ctx(), 180, journey())
    assert len(asked) == 5
    # Without a player (an eval, a request with no tag) nothing is kept.
    monkeypatch.setattr(odds, 'CACHE_SECONDS', 600)
    current_tag.set(CostTag())
    await odds.session_odds(ctx(), 30, journey())
    await odds.session_odds(ctx(), 30, journey())
    assert len(asked) == 7


async def test_asked_for_another_route_the_trophies_on_screen_change(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, _ = decided({2: answer(0.8, {'22': 1.0}), 5: answer(0.6, {'10': 1.0})})

    async def respond(**_params: Any) -> Any:
        return SimpleNamespace(output_text=json.dumps(WRITTEN))

    monkeypatch.setattr(llm, 'decide', decide)
    monkeypatch.setattr(llm, 'respond', respond)
    plan = await planner.plan_session(ctx(), 90, avoid=['Perto'], journey=journey())
    assert [s['trophy'] for s in plan['steps']] == ['Extra']


async def test_nexo_gets_the_likeliest_trophies_for_a_what_now_question(
    monkeypatch: pytest.MonkeyPatch, decision_on: None
) -> None:
    decide, asked = decided(
        {
            2: answer(0.8, {'22': 1.0}),
            4: answer(0.05, {'360': 1.0}),
            5: answer(0.8, {'10': 1.0}),
        }
    )
    monkeypatch.setattr(llm, 'decide', decide)
    note = await nexo.likely_note(ctx(), journey())
    # As likely: the quicker first. The counter, 6 hours away, does not fit the hour at all.
    assert note == (
        '\nMais prováveis de sair agora, numa sessão de 1h de onde o jogador está: '
        'Extra (80% de chance, ~10 min); Perto (80% de chance, ~25 min).'
    )
    assert 'one session of 60 minutes' in asked[0][0]
    # Without the journey (any other question) nothing is asked.
    asked.clear()
    assert await nexo.likely_note(ctx(), None) == ''
    assert asked == []


def test_a_trophy_done_on_the_way_is_not_stretched_to_the_players_median() -> None:
    real = TrophyTime(trophy='Drinque', minutes=45, players=20, quick=8)
    # The model says ~10 minutes: the fastest quarter (8) is the floor, not the median (45).
    assert odds.held(10, real) == 10
    assert odds.held(5, real) == 8
    # A long trophy the model times above the median stays as it is.
    assert odds.held(90, real) == 90
    # An older server without the fastest quarter: the median stands in, as before.
    assert odds.held(10, TrophyTime(trophy='X', minutes=30, players=5)) == 30
