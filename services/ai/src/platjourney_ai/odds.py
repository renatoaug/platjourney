"""What a player can really earn in the session they are about to play, and how long each one takes.

A session plan and Nexo's "what is the easiest now" used to leave the choice to the writing model,
which read the whole trophy list and picked grinds, trophies from chapters ahead and steps it then
said would not pop. Here a decision model (`llm.decide`) answers, for this player at this moment,
two questions per open trophy: the chance it pops in a session of the time asked, and how long it
takes from where the player is. The app then picks from those numbers (`choose`), and the writing
model only says how to do each step.

The answers depend on the player and the moment (where they are, what they just earned, their
counters, the time they have), so they are asked when the plan is made, never stored. What depends
only on the game (where each trophy falls) comes from the guide and the journey (`PlanJourney`).
"""

import asyncio
import logging
import math
import time
from dataclasses import dataclass
from typing import Any, cast

from . import costs, llm
from .schemas import GameContext, PlanHistory, PlanJourney, Trophy, TrophyReach, TrophyTime

log = logging.getLogger(__name__)

# Questions sent together; the model answers each one alone against the same state. Two per trophy.
BATCH = 60
# The longest the player waits on the odds, in seconds: past it, the plan is made as before.
WAIT_SECONDS = 20
# A trophy whose place opens this many steps past the player's is not something for this session:
# it is left out without asking, with no chance.
REACH_AHEAD = 1
# The most trophies asked about: the ones nearest along the journey first.
MOST_ASKED = 80
# How long each answer means, in minutes, and what the model reads for it.
SPANS: dict[str, tuple[float, str]] = {
    '10': (10, 'Up to 15 minutes'),
    '22': (22, '15 to 30 minutes'),
    '45': (45, '30 minutes to 1 hour'),
    '90': (90, '1 to 2 hours'),
    '180': (180, '2 to 4 hours'),
    '360': (360, 'More than 4 hours, or several sessions'),
}
# Real times count from this many players who earned the trophy.
MIN_PLAYERS = 3
# The most recent trophies the player earned, for where they are.
RECENT = 8
KINDS = {
    'natural': 'comes by itself by playing the story',
    'hunt': 'needs a specific action or search',
    'grind': 'is a long grind of repeated activity',
}


@dataclass
class Odds:
    """One open trophy for this session: the chance it pops if the player goes for it, the minutes
    it takes from where they are, and where the journey puts it (lower comes first)."""

    trophy: str
    chance: float
    minutes: int
    order: int


def _norm(name: str) -> str:
    return ' '.join(name.split()).casefold()


def _matches(t: Trophy, name: str) -> bool:
    key = _norm(name)
    return bool(key) and key in {_norm(t.name), _norm(t.name_en)}


def _items(guide: dict[str, Any] | None, key: str) -> list[dict[str, Any]]:
    value = (guide or {}).get(key)
    return (
        [cast(dict[str, Any], x) for x in cast(list[Any], value) if isinstance(x, dict)]
        if isinstance(value, list)
        else []
    )


def _pct(rate: float) -> str:
    return f'{rate:.1f}'.rstrip('0').rstrip('.')


def _english(ctx: GameContext, name: str) -> str:
    """A trophy the guide names, under its English name when the list has it."""
    t = next((t for t in ctx.trophies if _matches(t, name)), None)
    return (t.name_en or t.name) if t else name


def _open(ctx: GameContext) -> list[Trophy]:
    return [t for t in ctx.trophies if not t.earned and t.type != 'platinum']


def _reach_of(journey: PlanJourney | None) -> dict[str, TrophyReach]:
    return {r.trophy: r for r in (journey.reach if journey else [])}


def reachable(ctx: GameContext, journey: PlanJourney | None) -> list[Trophy]:
    """The open trophies worth asking about, nearest along the journey first: a trophy whose place
    opens further than the next step from the player's is out of this session's reach. Without a
    known place, every open trophy is."""
    trophies = _open(ctx)
    reach = _reach_of(journey)
    at = journey.position.at if journey and journey.position else None
    free = (ctx.guide or {}).get('storyline', {}).get('order') == 'free' if ctx.guide else False
    route = {name: i for i, name in enumerate(journey.route if journey else [])}

    def ahead(t: Trophy) -> bool:
        r = reach.get(t.name)
        return (
            at is not None
            and not free
            and r is not None
            and r.from_ is not None
            and r.from_ > at + REACH_AHEAD
        )

    def rank(t: Trophy) -> tuple[int, float]:
        r = reach.get(t.name)
        return (route.get(t.name, len(route)), float(r.expected) if r and r.expected else 1e9)

    return sorted((t for t in trophies if not ahead(t)), key=rank)[:MOST_ASKED]


def state(ctx: GameContext, minutes: float, journey: PlanJourney | None) -> str:
    """What every question is answered against: the game, the time, where the player is and what
    they earned last, and the story trophies with the step each unlocks at."""
    guide = ctx.guide or {}
    line = cast(dict[str, Any], guide.get('storyline') or {})
    unit = str(line.get('unit') or 'step')
    pos = journey.position if journey else None
    recent = sorted(
        (t for t in ctx.trophies if t.earned), key=lambda t: t.earned_at or '', reverse=True
    )[:RECENT]
    earned = [t.name_en or t.name for t in recent]
    lines = [
        f'Game: {ctx.title.name} ({ctx.title.platform}).',
        f'The player is about to play one session of {round(minutes)} minutes.',
        f'Progress: {ctx.title.earned} of {ctx.title.total} trophies ({ctx.title.progress}%).',
        f'Hours played so far: {round(ctx.hours_played)}.' if ctx.hours_played is not None else '',
        f'Where the player is in the main story: {pos.unit} {pos.at} of {pos.total}.'
        if pos
        else 'Where the player is in the main story is not known.',
        'Free order: the story steps can be played in any order.'
        if line.get('order') == 'free'
        else '',
        f'Trophies the player earned most recently, newest first: {"; ".join(earned)}.'
        if earned
        else 'The player has not earned any trophy yet.',
    ]
    story = [
        (int(p['from']), str(p.get('trophy')))
        for p in _items(guide, 'trophyPlaces')
        if isinstance(p.get('from'), int) and not isinstance(p.get('to'), int)
    ]
    if story:
        marks = '; '.join(f'{unit} {s}: {_english(ctx, n)}' for s, n in sorted(story))
        lines.append(f'Story trophies and the {unit} each unlocks at: {marks}.')
    return '\n'.join(x for x in lines if x)


def facts(
    t: Trophy,
    ctx: GameContext,
    journey: PlanJourney | None,
    history: PlanHistory | None,
) -> str:
    """What is known about one trophy: its text, progress, where the guide and the journey put it,
    how long it took real players, how earlier plans with it went and how rare it is."""
    guide = ctx.guide or {}
    unit = str(cast(dict[str, Any], guide.get('storyline') or {}).get('unit') or 'step')
    r = _reach_of(journey).get(t.name)
    kind = next(
        (
            str(k.get('kind'))
            for k in _items(guide, 'trophyKinds')
            if _matches(t, str(k.get('trophy')))
        ),
        None,
    )
    time = next((x for x in (journey.times if journey else []) if x.trophy == t.name), None)
    outcome = next((o for o in (history.outcomes if history else []) if o.trophy == t.name), None)
    parts = [
        f'Trophy "{t.name_en or t.name}" ({t.type}'
        + (', add-on content' if t.group_id != 'default' else '')
        + f'): {t.detail_en or t.detail}.',
        f'Progress: {t.progress_value or 0} of {t.progress_target}.'
        if t.progress_target and t.progress_target > 1
        else '',
        f'It can first be worked on at {unit} {r.from_}.' if r and r.from_ is not None else '',
        f'The journey expects it around {unit} {r.expected}.'
        if r and r.expected is not None
        else '',
        'It keeps going over time rather than coming at one moment.' if r and r.keeps_going else '',
        f'The guide says it {KINDS[kind]}.' if kind in KINDS else '',
        f'Players who earned it took {time.quick or time.minutes} minutes from their previous '
        f'trophy when going straight for it (fastest quarter) and a median of {time.minutes} '
        f'with whatever else they played in between ({time.players} players, '
        f'{round(time.same_sitting * 100)}% within the same session).'
        if time and time.players >= MIN_PLAYERS
        else '',
        f'In earlier session plans it was earned {outcome.done} of {outcome.offered} times.'
        if outcome and outcome.offered >= MIN_PLAYERS
        else '',
        f'{_pct(t.earned_rate)}% of all players have it.' if t.earned_rate > 0 else '',
    ]
    return ' '.join(p for p in parts if p)


def questions(
    trophies: list[Trophy],
    ctx: GameContext,
    minutes: float,
    journey: PlanJourney | None,
    history: PlanHistory | None,
) -> dict[str, Any]:
    """Two questions per trophy: `c<id>` whether it pops in this session, `m<id>` how long it
    takes from where the player is."""
    out: dict[str, Any] = {}
    span = round(minutes)
    for t in trophies:
        about = facts(t, ctx, journey, history)
        out[f'c{t.id}'] = {
            'type': 'choice',
            'criteria': {
                'yes': f'Earns it within this {span}-minute session',
                'no': 'Does not earn it in this session',
            },
            'instructions': (
                f'{about} If the player goes for this trophy now, from exactly where they are in '
                f'the game, do they earn it within this {span}-minute session? A trophy from a '
                'part of the story they have not reached, a long grind or a count far from its '
                'target does not pop in one session.'
            ),
        }
        out[f'm{t.id}'] = {
            'type': 'choice',
            'criteria': {k: v[1] for k, v in SPANS.items()},
            'instructions': (
                f'{about} If the player goes for this trophy now, from exactly where they are in '
                'the game, how long until it pops? Count the travel, the attempts and the story '
                'that has to be played before it.'
            ),
        }
    return out


def _probs(answer: object) -> dict[str, float]:
    if not isinstance(answer, dict):
        return {}
    probs = cast(dict[str, Any], answer).get('probabilities')
    if not isinstance(probs, dict):
        return {}
    return {
        str(k): float(v)
        for k, v in cast(dict[str, Any], probs).items()
        if isinstance(v, int | float)
    }


def median_span(spans: dict[str, float]) -> float:
    """The minutes of the span where half the probability is reached, shortest first. A mean would
    let a small chance of "more than 4 hours" turn a quick trophy into an hour and a half."""
    known = sorted((SPANS[k][0], p) for k, p in spans.items() if k in SPANS)
    total = sum(p for _, p in known) or 1
    seen = 0.0
    for minutes, p in known:
        seen += p
        if seen >= total / 2:
            return minutes
    return known[-1][0] if known else SPANS['45'][0]


def held(estimate: float, real: TrophyTime | None) -> float:
    """The model's estimate, never faster than the players' fastest quarter. The median is no
    floor (it counts what they played in between) and no ceiling either: it only comes from the
    players who did it in one sitting, so a trophy most leave for another day reads too short."""
    if not real:
        return estimate
    return max(estimate, real.quick or real.minutes)


def read(
    trophies: list[Trophy], answers: dict[str, Any], journey: PlanJourney | None
) -> list[Odds]:
    """The answers as odds. A trophy without both answers is left out. The minutes are the median
    span (`median_span`), never faster than the fastest quarter of the players who earned it
    (going straight for it), when enough have. The median was the floor before, and a trophy done
    on the way (a drink at a bar) came out at 45 minutes."""
    times = {x.trophy: x for x in (journey.times if journey else []) if x.players >= MIN_PLAYERS}
    out: list[Odds] = []
    for i, t in enumerate(trophies):
        chance = _probs(answers.get(f'c{t.id}'))
        spans = _probs(answers.get(f'm{t.id}'))
        if not chance or not spans:
            continue
        yes = chance.get('yes', 0) / (sum(chance.values()) or 1)
        real = times.get(t.name)
        out.append(
            Odds(
                trophy=t.name,
                chance=round(yes, 2),
                minutes=max(5, round(held(median_span(spans), real))),
                order=i,
            )
        )
    return out


# How long the odds of a player's game are reused, in seconds. A plan with nothing to promise
# offers a longer session ("Build a 2-hour route"), and `fits_in` read that offer from these same
# odds: the follow-up reuses them instead of asking the decision model again, so the longer plan is
# the one that was offered. A chance asked for a shorter session only understates a longer one.
CACHE_SECONDS = 600


@dataclass
class _Cached:
    minutes: float
    odds: list[Odds]
    at: float


cache: dict[tuple[str, str, tuple[Any, ...]], _Cached] = {}


def _cache_key(ctx: GameContext, journey: PlanJourney | None) -> tuple[str, str, tuple[Any, ...]]:
    """The player and game, and what the odds were asked against: a trophy earned or a counter
    moved since then asks again."""
    user = costs.current_tag.get().user or ''
    pos = journey.position.at if journey and journey.position else None
    state = tuple((t.id, t.earned, t.progress_value) for t in ctx.trophies)
    return (user, ctx.game.id, (pos, state))


def _cached(key: tuple[str, str, tuple[Any, ...]], minutes: float) -> list[Odds] | None:
    now = time.monotonic()
    for k in [k for k, v in cache.items() if now - v.at > CACHE_SECONDS]:
        del cache[k]
    hit = cache.get(key)
    return hit.odds if hit and minutes >= hit.minutes else None


async def session_odds(
    ctx: GameContext,
    minutes: float,
    journey: PlanJourney | None,
    history: PlanHistory | None = None,
) -> list[Odds]:
    """The odds of every open trophy in reach for one session, nearest along the journey first.
    Empty when the decision model is off or fails: the caller then works as before. The odds a
    player got for a game are reused for 10 minutes for a session as long or longer
    (`CACHE_SECONDS`), as long as nothing on the trophy list moved; a request without a player is
    always asked."""
    if not llm.decide_on():
        return []
    key = _cache_key(ctx, journey)
    if key[0]:
        hit = _cached(key, minutes)
        if hit is not None:
            return hit
    found = await _ask(ctx, minutes, journey, history)
    if found and key[0]:
        cache[key] = _Cached(minutes, found, time.monotonic())
    return found


async def _ask(
    ctx: GameContext,
    minutes: float,
    journey: PlanJourney | None,
    history: PlanHistory | None,
) -> list[Odds]:
    trophies = reachable(ctx, journey)
    if not trophies:
        return []
    asked = questions(trophies, ctx, minutes, journey, history)
    where = state(ctx, minutes, journey)
    keys = list(asked)
    parts = [{k: asked[k] for k in keys[i : i + BATCH]} for i in range(0, len(keys), BATCH)]
    try:
        replies = await asyncio.wait_for(
            asyncio.gather(*(llm.decide(where, part) for part in parts)), WAIT_SECONDS
        )
    except TimeoutError:
        log.warning('session odds took over %ss for %s', WAIT_SECONDS, ctx.game.id)
        return []
    except Exception:
        log.exception('session odds failed for %s', ctx.game.id)
        return []
    answers: dict[str, Any] = {}
    for reply in replies:
        answers |= reply
    return read(trophies, answers, journey)


# What a session can promise (the server holds the plan to the same: planner.ts `shapeCore`).
CORE_SHARE = 0.6
TOTAL_SHARE = 0.85
SHORT_SESSION = 30
CORE_STEPS = 3
MOST_STEPS = 6
# The chance a trophy needs to be promised, and to be offered if time is left.
CORE_CHANCE = 0.5
BONUS_CHANCE = 0.3


@dataclass
class Pick:
    odds: Odds
    core: bool
    # Minutes of this session spent moving the trophy forward, on a progress step (`progress`): the
    # trophy takes longer than that and is not promised. None on a step whose trophy pops.
    spend: int | None = None


def choose(odds: list[Odds], minutes: float) -> list[Pick]:
    """The session's steps from the odds. The core is what the session promises: the likeliest
    trophies (one in a short session, three at most), each with at least an even chance, within 60%
    of the time. The extras are the likeliest of the rest (from 30%) that still fit in 85% of the
    time. Within each, the journey's order: story first. Empty when nothing can be promised: no
    trophy is likely enough and short enough for this session (`fits_in` says how long would do)."""
    ranked = sorted(odds, key=lambda o: (-o.chance, o.order))
    most = 1 if minutes <= SHORT_SESSION else CORE_STEPS
    core: list[Odds] = []
    used = 0
    for o in ranked:
        if len(core) >= most:
            break
        if o.chance < CORE_CHANCE or used + o.minutes > minutes * CORE_SHARE:
            continue
        core.append(o)
        used += o.minutes
    if not core:
        return []
    extra: list[Odds] = []
    for o in ranked:
        if len(core) + len(extra) >= MOST_STEPS:
            break
        if o in core or o.chance < BONUS_CHANCE or used + o.minutes > minutes * TOTAL_SHARE:
            continue
        extra.append(o)
        used += o.minutes

    def by_order(xs: list[Odds]) -> list[Odds]:
        return sorted(xs, key=lambda o: o.order)

    return [Pick(o, True) for o in by_order(core)] + [Pick(o, False) for o in by_order(extra)]


# The session lengths the app offers, in minutes.
SESSIONS = (30, 60, 120, 180, 300)


def fits_in(odds: list[Odds]) -> int | None:
    """The shortest session the app offers in which something can be promised, or None."""
    return next((m for m in SESSIONS if choose(odds, m)), None)


def progress(odds: list[Odds], minutes: float) -> list[Pick]:
    """When nothing can be promised (`choose` is empty), a session that moves trophies forward:
    the trophies in reach that take longer than what a session promises (a count, a grind, a long
    stretch of story), the nearest to popping first, since the session takes it furthest. One step
    in a short session or when only one qualifies, with 85% of the time; otherwise the nearest as
    the core, with 60%, and the next as an extra, with what is left up to 85%. Empty when nothing
    in reach is long: what is left is short and unlikely, and playing longer would not help."""
    long = sorted(
        (o for o in odds if o.minutes > minutes * CORE_SHARE), key=lambda o: (o.minutes, o.order)
    )
    if not long:
        return []
    total = max(5, math.floor(minutes * TOTAL_SHARE))
    if minutes <= SHORT_SESSION or len(long) == 1:
        return [Pick(long[0], True, spend=total)]
    core = max(5, math.floor(minutes * CORE_SHARE))
    return [Pick(long[0], True, spend=core), Pick(long[1], False, spend=max(5, total - core))]


def likeliest(odds: list[Odds], minutes: float, most: int = 5) -> list[Odds]:
    """The trophies most likely to pop now, for Nexo's "what is the easiest now": only the ones
    that fit in the session (`minutes`), the likeliest first, the quicker one when two are as
    likely. Empty when nothing fits."""
    fits = [o for o in odds if o.minutes <= minutes]
    return sorted(fits, key=lambda o: (-o.chance, o.minutes, o.order))[:most]
