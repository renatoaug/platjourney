/** Where everything sits on the large-screen journey road. The road is the recommended order: what
 * the player already earned sits behind them, small, by date; then the player; then every trophy
 * still to get, the suggested one first and then in the order the journey recommends. Every stop is numbered along the whole journey. Earning one takes
 * it off the road ahead, so the rest moves up. The platinum closes the road. */
import { trophyWhen, usualStep } from '../../../../shared/journey/places'
import type { CampaignTrack } from './campaign-track'
import { trophyKey } from './campaign-track'
import { personalRoadmap, trophyAdvice, trophyKind, trophyRoadmap } from './trophy-roadmap'
import type { CurrentGame, Trophy } from './types'

const BEHIND = 124
const AHEAD = 164
const YOU = 120
const PAD = 70
/** The width three stops need: a narrower road is drawn smaller to keep three in view. */
export const THREE_STOPS = 3 * AHEAD + PAD

export interface RoadStop {
  trophy: Trophy
  x: number
  /** 1, 2, 3… along the whole journey, the earned ones first. */
  order: number
  /** Already earned: it sits behind the player. */
  behind: boolean
  /** Where the story opens it, when the guide says. */
  from?: number
  /** Where it closes, for a trophy that runs over a stretch (past the story's end: after it). */
  to?: number
  /** Index of the chapter it opens in, in `track.chapters`. */
  chapter?: number
  /** The guide warns it can be lost. */
  missable: boolean
  /** A story trophy: it falls exactly at its step. */
  story: boolean
  /** Where the app's players usually got it, when that (not where it opens) sets its place. */
  around?: number
  /** It opens only once the step it names is over (the step that ends a chapter): "after it". */
  after?: boolean
  /** Still to get, and it closes a chapter of the story: the chapter's number (or 0 for the finale). */
  closes?: number
}

interface RoadBand {
  chapter: number
  left: number
  right: number
}

function chapterAt(track: CampaignTrack | undefined, from?: number) {
  if (!track || from === undefined) return undefined
  const i = track.chapters.findIndex((c) => c.from <= from && c.to >= from)
  return i < 0 ? undefined : i
}

/** The chapters the road goes through. The story only moves forward: a trophy that opens early
 * but that the route leaves for later belongs to the chapter the road is in by then, so a band
 * never goes back to an earlier chapter. */
function bandsOf(stops: RoadStop[]) {
  const bands: RoadBand[] = []
  let reached = -1
  for (const stop of stops) {
    if (stop.chapter !== undefined) reached = Math.max(reached, stop.chapter)
    if (reached < 0) continue
    const last = bands.at(-1)
    if (last && last.chapter === reached) last.right = stop.x + AHEAD / 2
    else bands.push({ chapter: reached, left: stop.x - AHEAD / 2, right: stop.x + AHEAD / 2 })
  }
  return bands
}

/** The chapter a stop belongs to. The guide names the step after which a trophy opens: one placed
 * on the step that ends a chapter, other than the story trophy that ends it, opens in the next
 * chapter (`after`). Placed where players got it, it belongs to the chapter of that step. */
function stopChapter(
  track: CampaignTrack | undefined,
  from?: number,
  story = false,
  around?: number,
) {
  const found = chapterAt(track, from)
  const ends = found !== undefined ? track?.chapters[found] : undefined
  if (around !== undefined) return { chapter: chapterAt(track, around), after: false, ends }
  const after = !story && found !== undefined && ends?.to === from && !!track?.chapters[found + 1]
  return { chapter: after && found !== undefined ? found + 1 : found, after, ends }
}

/** Where players usually got a trophy the road places by them (ADR-016), when that is past where
 * it opens: the stop says so instead of the opening step. Not a story trophy, not a missable, and
 * not one the guide gives a stretch for (that one reads as its stretch); one that keeps going with
 * no end in the guide (a count of 8 garages) counts. */
function aroundStep(trophy: Trophy, game: CurrentGame, from?: number, to?: number) {
  if (from === undefined || (to !== undefined && to !== from)) return undefined
  if (trophyKind(trophy, game.guide) === 'natural' || trophyAdvice(trophy, game.guide).warning)
    return undefined
  const usual = usualStep(trophy, game.guide)?.step
  return usual !== undefined && usual > from ? usual : undefined
}

export function roadLayout(game: CurrentGame, track?: CampaignTrack) {
  // The same order as the journey everywhere else: the guide's route, adjusted to the player
  // (personalRoadmap). Nothing is reordered on top of it here.
  const reference = trophyRoadmap(game.trophies, game.guide).flatMap((s) => s.trophies)
  const ordered = personalRoadmap(reference, game.guide).filter(
    (t) => t.groupId === 'default' && t.type !== 'platinum',
  )
  const earned = ordered
    .filter((t) => t.earned)
    .sort((a, b) => (a.earnedAt ?? '').localeCompare(b.earnedAt ?? ''))
  // The suggestion is the server's focus, as on the journey; else the first trophy ahead. It is
  // the next stop on the road, right after the player; the rest keeps the journey's order.
  const done = game.trophies.some((t) => t.type === 'platinum' && t.earned)
  const focus = done || game.guide?.unobtainable ? undefined : game.focus?.trophy
  const pending = ordered.filter((t) => !t.earned)
  const suggested = pending.find((t) => focus && trophyKey(t) === trophyKey(focus))
  const ahead = suggested ? [suggested, ...pending.filter((t) => t !== suggested)] : pending
  const next = done ? undefined : ahead[0]
  const place = (trophy: Trophy) => {
    const when = trophyWhen(trophy, game.trophies, game.guide)
    const from = when?.from
    const to = when?.to
    const story = trophyKind(trophy, game.guide) === 'natural'
    const around = aroundStep(trophy, game, from, to)
    const { chapter, after, ends } = stopChapter(track, from, story, around)
    // Only ahead: one already earned has no chapter left to close.
    const closes =
      !trophy.earned && ends && ends.to === from && story ? (ends.number ?? 0) : undefined
    return {
      from,
      to,
      chapter,
      after: after || undefined,
      around,
      story,
      closes,
      missable: !trophy.earned && !!trophyAdvice(trophy, game.guide).warning,
    }
  }
  let x = PAD
  const behind: RoadStop[] = earned.map((trophy, i) => {
    const stop = { trophy, x: x + BEHIND / 2, order: i + 1, behind: true, ...place(trophy) }
    x += BEHIND
    return stop
  })
  // The player's spot only once the journey started and while it lasts.
  const started = earned.length > 0 && !done
  const youX = started ? x + YOU / 2 : x
  if (started) x += YOU
  const forward: RoadStop[] = ahead.map((trophy, i) => {
    const stop = {
      trophy,
      x: x + AHEAD / 2,
      order: earned.length + i + 1,
      behind: false,
      ...place(trophy),
    }
    x += AHEAD
    return stop
  })
  const goalX = x + 90
  // How far each chapter is: of the trophies that open in it, how many are earned.
  const progress = (track?.chapters ?? []).map((_, i) => {
    const all = [...behind, ...forward].filter((s) => s.chapter === i)
    return { earned: all.filter((s) => s.trophy.earned).length, total: all.length }
  })
  return {
    progress,
    stops: [...behind, ...forward],
    behind: behind.length,
    bands: bandsOf(forward),
    next,
    youX,
    goalX,
    width: goalX + 130,
  }
}

export type RoadLayout = ReturnType<typeof roadLayout>
