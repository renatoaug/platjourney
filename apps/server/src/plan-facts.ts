/** What a session plan is built on besides the trophy list: the journey's own route from where the
 * player is, so the plan and the journey name the same next trophy, and how long each trophy took
 * the players who earned it. */
import { playerPosition, routeAhead, trophyReach } from '../../../shared/journey/places.ts'
import { trophyTimes } from '../../../shared/journey/times.ts'
import { tidy, todaysFocus } from './focus.ts'
import type { GameContext } from './nexo.ts'
import { listUnlocks } from './player-steps.ts'

/** How many trophies of the route the plan is told about: a session never reaches further. */
const ROUTE_LENGTH = 15

/** The open base-game trophies in the journey's order: its focus first, then the ones ahead of the
 * player (by the guide's places, else by the roadmap's phases), then the rest. */
export function journeyRoute(ctx: Pick<GameContext, 'trophies' | 'guide'>): string[] {
  const base = ctx.trophies.filter((t) => t.groupId === 'default' && t.type !== 'platinum')
  const open = base.filter((t) => !t.earned)
  const byName = new Map(open.map((t) => [tidy(t.name), t]))
  // The roadmap's order, each trophy once; one it does not name goes after them.
  const phased = [...new Set((ctx.guide?.roadmap ?? []).flatMap((r) => r.trophies ?? []).map(tidy))]
    .map((n) => byName.get(n))
    .filter((t) => t !== undefined)
  const inOrder = [...new Set([...phased, ...open])]
  // By the names PSN gives, as the trophy list has them: the plan matches its steps on those.
  const focus = byName.get(todaysFocus(ctx).trophy?.name ?? '')?.name
  const names = routeAhead(inOrder, base, ctx.guide).map((t) => t.name)
  return [...new Set([...(focus ? [focus] : []), ...names])].slice(0, ROUTE_LENGTH)
}

/** Where an open trophy stands from the player's place: the step it can first be worked on, the
 * step it is expected to fall at, and whether it keeps going (a count, a grind) or comes at once. */
export interface TrophyReach {
  trophy: string
  from?: number
  expected?: number
  keepsGoing: boolean
}

export interface PlanFacts {
  route: string[]
  position?: { unit: string; at: number; total: number }
  times: { trophy: string; minutes: number; quick: number; players: number; sameSitting: number }[]
  reach: TrophyReach[]
}

/** Every open trophy but the platinum, the game's and its add-ons', as the guide places it. */
export function reachOf(ctx: Pick<GameContext, 'trophies' | 'guide'>): TrophyReach[] {
  const open = ctx.trophies.filter((t) => !t.earned && t.type !== 'platinum')
  return trophyReach(open, ctx.trophies, ctx.guide).map((r) => ({
    trophy: r.trophy.name,
    ...(r.from !== undefined ? { from: r.from } : {}),
    ...(r.expected !== undefined ? { expected: r.expected } : {}),
    keepsGoing: r.keepsGoing,
  }))
}

/** The route, the player's place along the game, the open trophies' real times and where each
 * open trophy stands from that place. */
export async function planFacts(ctx: GameContext): Promise<PlanFacts> {
  const np = ctx.title.npCommunicationId
  const open = new Map(ctx.trophies.filter((t) => !t.earned).map((t) => [t.id, t.name]))
  const times = np
    ? trophyTimes(await listUnlocks(np)).flatMap((t) => {
        const trophy = open.get(t.trophyId)
        return trophy
          ? [
              {
                trophy,
                minutes: t.minutes,
                quick: t.quick,
                players: t.players,
                sameSitting: t.sameSitting,
              },
            ]
          : []
      })
    : []
  const base = ctx.trophies.filter((t) => t.groupId === 'default' && t.type !== 'platinum')
  const position = playerPosition(base, ctx.guide)
  return { route: journeyRoute(ctx), ...(position ? { position } : {}), times, reach: reachOf(ctx) }
}
