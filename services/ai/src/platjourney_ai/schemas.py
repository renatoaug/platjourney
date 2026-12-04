"""What the Bun server sends: the facts about a player and a game, in its camelCase JSON.

Models accept unknown fields so the server can send more than a feature reads.
"""

import math
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class Wire(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra='allow')


class Game(Wire):
    id: str
    name: str
    platforms: list[str] = []
    genres: list[str] = []
    themes: list[str] = []
    modes: list[str] = []
    release_year: int | None = None
    summary: str | None = None


class TitleProgress(Wire):
    name: str
    platform: str
    progress: int
    earned: int
    total: int


class Trophy(Wire):
    id: int
    name: str
    detail: str
    name_en: str
    detail_en: str = ''
    type: str
    rarity: str = ''
    earned_rate: float = 0
    earned: bool
    earned_at: str | None = None
    hidden: bool = False
    # "default" is the base game; "001", "002"... are DLC groups.
    group_id: str = 'default'
    # PS5 titles expose per-trophy progress (3/10 collectibles) when the game tracks it.
    progress_value: int | None = None
    progress_target: int | None = None
    progress_rate: int | None = None


class GroupCounts(Wire):
    earned: int
    total: int
    remaining: int | None = None


class TitleGroups(Wire):
    base: GroupCounts
    dlc: GroupCounts | None = None


class TrophyOutcome(Wire):
    """One trophy across the closed session plans of a game: in how many it was, and earned in."""

    trophy: str
    offered: int
    done: int


class PlanHistory(Wire):
    """How the session plans of a game went: every player's outcomes per trophy, and the trophies
    this player left undone in their own earlier plans."""

    outcomes: list[TrophyOutcome] = []
    missed: list[str] = []


class TrophyTime(Wire):
    """How long a trophy took the players who earned it: the median minutes after the trophy
    before it, among those who got both in one sitting, and the share of players that did."""

    trophy: str
    minutes: int
    players: int
    same_sitting: float = 1
    # The fastest quarter of those players: close to going straight for it. Absent (an older
    # server), the median stands in.
    quick: int | None = None


class PlayerPosition(Wire):
    """Where the player is along the game, in the guide's steps (mission 12 of 35)."""

    unit: str
    at: int
    total: int


class TrophyReach(Wire):
    """Where an open trophy stands from the player's place, as the journey reads the guide: the step
    it can first be worked on, the step it is expected to fall at, and whether it keeps going (a
    count, a grind) instead of coming at one moment."""

    trophy: str
    from_: int | None = Field(default=None, alias='from')
    expected: int | None = None
    keeps_going: bool = False


class PlanJourney(Wire):
    """What the journey says, for the plan to follow: its route from where the player is, the
    nearest trophy first, the player's place along the game, the trophies' real times and where
    each open trophy stands."""

    route: list[str] = []
    position: PlayerPosition | None = None
    times: list[TrophyTime] = []
    reach: list[TrophyReach] = []


class JourneyNext(Wire):
    """Why the journey picked its next trophy (`todaysFocus` on the server): the rule, where it
    opens in the story and where the app's players usually got it."""

    trophy: str = Field(max_length=200)
    why: Literal['missable', 'almost', 'opens', 'ahead', 'order']
    unit: str | None = None
    opens_at: int | None = None
    players_at: int | None = None
    players: int | None = None


class GameContext(Wire):
    """The game a player is on: PSN progress, the trophy list and the researched guide."""

    game: Game
    title: TitleProgress
    trophies: list[Trophy] = Field(max_length=3000)
    guide: dict[str, Any] | None = None
    groups: TitleGroups | None = None
    # The same pending target used by the journey and proactive notices, not a location.
    journey_focus: str | None = None
    # Why that trophy, so a "why this one?" is answered from the rule, not guessed.
    journey_next: JourneyNext | None = None
    # Hours played so far, from PSN (may lag a session behind).
    hours_played: float | None = None
    # Account preference: count DLC trophies in the progress shown.
    include_dlc_progress: bool = False
    # False when the player does not own the game: Nexo talks about it before they buy it.
    owned: bool = True
    # The app's language for this player: Nexo writes in it.
    locale: Literal['pt-BR', 'en'] = 'pt-BR'


class Shown(BaseModel):
    earned: int
    total: int
    progress: int
    label: str


def shown_progress(ctx: GameContext) -> Shown:
    """Progress as the player chose to see it: the base game only by default, which is what
    the platinum needs, or with DLC counted in."""
    g = ctx.groups
    if g is None:
        return Shown(
            earned=ctx.title.earned, total=ctx.title.total, progress=ctx.title.progress, label=''
        )
    with_dlc = ctx.include_dlc_progress and g.dlc is not None
    earned = g.base.earned + (g.dlc.earned if with_dlc and g.dlc else 0)
    total = g.base.total + (g.dlc.total if with_dlc and g.dlc else 0)
    label = (' com DLC' if with_dlc else ' do jogo base') if g.dlc else ''
    return Shown(
        earned=earned,
        total=total,
        progress=_round_half_up(earned / total * 100) if total else 0,
        label=label,
    )


def _round_half_up(x: float) -> int:
    """Like JavaScript's Math.round: 12.5 is 13 (Python's round() gives 12)."""
    return math.floor(x + 0.5)
