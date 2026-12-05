/** A sitting: the trophies a player earns in one stretch of play, and which of them stand out
 * enough for a notice of their own. Every other trophy waits for the notice that closes the
 * sitting, which lists them all (watcher.ts). */
import { trophyMatches } from '../../../shared/journey/ongoing.ts'
import { SITTING_GAP_MS } from '../../../shared/journey/times.ts'
import type { GameContext } from './nexo.ts'

type Trophy = GameContext['trophies'][number]

/** A trophy fewer than this share of players has (in %) is hard enough for a notice of its own. */
export const RARE_NOTICE_RATE = 2

/** A PSN counter at least this long (kills, items, matches) is laborious, unless the guide says it
 * comes naturally while playing. */
export const LONG_COUNTER = 20

/** With PSN showing the player out of the game (offline, in another game, or hiding their status),
 * this long without a trophy closes the sitting; in the game, only the gap between sittings does. */
export const AWAY_GAP_MS = 60 * 60_000

export { SITTING_GAP_MS }

/** Why a trophy gets its own notice when it pops. */
export type Standout = 'platinum' | 'hardest' | 'laborious'

const named = (t: Trophy, name?: string | null) => !!name && trophyMatches(t, name)

/** The guide's hardest trophy, the rarest of the base game's list, or one fewer than
 * RARE_NOTICE_RATE% of players have. The platinum has its own reason. */
export function isHardest(ctx: Pick<GameContext, 'trophies' | 'guide'>, t: Trophy): boolean {
  if (t.type === 'platinum') return false
  if (named(t, ctx.guide?.hardest?.trophy)) return true
  if (!(t.earnedRate > 0)) return false
  if (t.earnedRate < RARE_NOTICE_RATE) return true
  if (t.groupId !== 'default') return false
  const rates = ctx.trophies
    .filter((x) => x.groupId === 'default' && x.type !== 'platinum' && x.earnedRate > 0)
    .map((x) => x.earnedRate)
  return t.earnedRate <= Math.min(...rates)
}

/** The guide's most tedious trophy, one its kinds call a grind, or a long PSN counter the guide
 * does not call natural. */
export function isLaborious(ctx: Pick<GameContext, 'guide'>, t: Trophy): boolean {
  if (t.type === 'platinum') return false
  if (named(t, ctx.guide?.mostTedious?.trophy)) return true
  const kind = ctx.guide?.trophyKinds?.find((k) => trophyMatches(t, k.trophy))?.kind
  if (kind === 'grind') return true
  return kind !== 'natural' && (t.progressTarget ?? 0) >= LONG_COUNTER
}

/** Why this trophy stands out, or undefined for an ordinary one. Read from the trophy, the list and
 * the guide only, so it says the same whenever it is asked. */
export function standout(
  ctx: Pick<GameContext, 'trophies' | 'guide'>,
  t: Trophy,
): Standout | undefined {
  if (t.type === 'platinum') return 'platinum'
  if (isHardest(ctx, t)) return 'hardest'
  if (isLaborious(ctx, t)) return 'laborious'
  return undefined
}

/** The trophies of a sitting not told yet, stored on the title: every one the watcher saw earned
 * since the last closing notice (`ids`), and those already told in a notice of their own (`told`). */
export interface Sitting {
  ids: number[]
  told: number[]
}

export const NO_SITTING: Sitting = { ids: [], told: [] }

const time = (t: Trophy) => (t.earnedAt ? new Date(t.earnedAt).getTime() : Number.NaN)

/** The sitting's trophies as the list has them, in the order they were earned. */
export function sittingTrophies(ctx: Pick<GameContext, 'trophies'>, sitting: Sitting): Trophy[] {
  const ids = new Set(sitting.ids)
  return ctx.trophies.filter((t) => ids.has(t.id)).sort((a, b) => (time(a) || 0) - (time(b) || 0))
}

/** When the sitting's last trophy popped; undefined when the list has none of them with a time. */
function lastAt(ctx: Pick<GameContext, 'trophies'>, sitting: Sitting): number | undefined {
  const times = sittingTrophies(ctx, sitting)
    .map(time)
    .filter((n) => !Number.isNaN(n))
  return times.length ? Math.max(...times) : undefined
}

/** Whether trophies just seen begin another sitting: the first of them came more than
 * SITTING_GAP_MS after the sitting's last one. */
export function startsAnother(
  ctx: Pick<GameContext, 'trophies'>,
  sitting: Sitting,
  earned: Trophy[],
): boolean {
  const last = lastAt(ctx, sitting)
  const first = Math.min(...earned.map(time).filter((n) => !Number.isNaN(n)))
  if (last === undefined) return true
  return Number.isFinite(first) && first - last > SITTING_GAP_MS
}

/** Whether a sitting with no new trophy is over: SITTING_GAP_MS since its last trophy, or
 * AWAY_GAP_MS with the player out of the game. A sitting whose trophies the list no longer has a
 * time for is over too: nothing would ever close it. */
export function sittingOver(
  ctx: Pick<GameContext, 'trophies'>,
  sitting: Sitting,
  inGame: boolean,
  now = Date.now(),
): boolean {
  const last = lastAt(ctx, sitting)
  if (last === undefined) return true
  const quiet = now - last
  return quiet >= SITTING_GAP_MS || (!inGame && quiet >= AWAY_GAP_MS)
}

/** The sitting with trophies just seen added; `told` are those that got a notice of their own. */
export function joined(sitting: Sitting, earned: Trophy[], told: Trophy[]): Sitting {
  const ids = new Set(sitting.ids)
  const toldIds = new Set(sitting.told)
  for (const t of earned) ids.add(t.id)
  for (const t of told) toldIds.add(t.id)
  return { ids: [...ids], told: [...toldIds].filter((id) => ids.has(id)) }
}

/** Whether a closing notice has anything to tell: a trophy that did not get its own notice. */
export const worthRecap = (sitting: Sitting) => sitting.ids.some((id) => !sitting.told.includes(id))

export const sameSitting = (a: Sitting, b: Sitting) =>
  a.ids.length === b.ids.length &&
  a.told.length === b.told.length &&
  a.ids.every((id) => b.ids.includes(id)) &&
  a.told.every((id) => b.told.includes(id))
