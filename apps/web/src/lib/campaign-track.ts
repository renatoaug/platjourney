import { trophyNeeds } from '../../../../shared/journey/graph'
import { trophyMatches } from '../../../../shared/journey/ongoing'
import { playerPosition, routeAhead, trophyReach } from '../../../../shared/journey/places'
import { personalRoadmap, trophyKind, trophyRoadmap } from './trophy-roadmap'
import type { CurrentGame, GuideDetail, Trophy } from './types'

export const trophyKey = (trophy: Trophy) => `${trophy.groupId}:${trophy.id}`

/** The same guide order and server focus used by the existing journey. Never recommend an earned
 * trophy, an unobtainable platinum, or work after the base platinum has been confirmed. */
export function campaignOrder(game: CurrentGame) {
  const reference = trophyRoadmap(game.trophies, game.guide).flatMap((s) => s.trophies)
  const ordered = personalRoadmap(reference, game.guide)
  const done = game.trophies.some((t) => t.type === 'platinum' && t.earned)
  const pending = routeAhead(
    ordered.filter((t) => !t.earned && t.type !== 'platinum' && t.groupId === 'default'),
    game.trophies,
    game.guide,
  ).filter((t) => !trophyNeeds(t, game.trophies, game.guide)?.lost)
  const focus = game.focus?.trophy
  const next =
    done || game.guide?.unobtainable || !game.guide
      ? undefined
      : (pending.find((t) => focus && trophyKey(t) === trophyKey(focus)) ?? pending[0])
  return { ordered, pending, next, done }
}

interface CampaignPin {
  key: string
  from: number
  side: 'story' | 'world'
  trophies: Trophy[]
}

export interface CampaignChapter {
  from: number
  to: number
  number?: number
  finale?: boolean
  /** The trophy that pops when the chapter is finished. */
  trophy?: Trophy
}

/** Only explicit chapter-completion objectives name chapters. A numbered mission, a roadmap phase
 * or the nth story trophy is not evidence of a chapter boundary. Missing stretches stay unnamed. */
function chaptersOf(pins: CampaignPin[], guide: GuideDetail, total: number): CampaignChapter[] {
  if (guide.storyline?.unit === 'chapter')
    return Array.from({ length: total }, (_, i) => ({ from: i + 1, to: i + 1, number: i + 1 }))
  const ends = pins
    .filter((p) => p.side === 'story' && p.from <= total)
    .flatMap((p) =>
      p.trophies.flatMap((t) => {
        const match = `${t.detailEn ?? ''}\n${t.detail}`.match(
          /(?:complete|finish|conclua|complete o|termine)\s+(?:the\s+|o\s+)?(?:chapter|capítulo)\s+(\d+)\s*[.!]?\s*(?:$|\n)/i,
        )
        return match ? [{ to: p.from, number: Number(match[1]), trophy: t }] : []
      }),
    )
    .sort((a, b) => a.to - b.to)
  const chapters: CampaignChapter[] = []
  let from = 1
  let previous = 0
  for (const end of ends) {
    // Without the previous chapter's end, its start cannot be inferred.
    if (end.to < from || end.number !== previous + 1) continue
    chapters.push({ from, ...end })
    from = end.to + 1
    previous = end.number
  }
  if (from <= total) {
    const finale = pins.some(
      (p) =>
        p.from === total &&
        p.side === 'story' &&
        p.trophies.some((t) =>
          /final mission|última missão|missão final/i.test(`${t.detailEn} ${t.detail}`),
        ),
    )
    chapters.push({ from, to: total, finale })
  }
  return chapters
}

/** The chapter the player is in, only where the trophies prove it: a numbered chapter ends with a
 * trophy that pops as it is finished, so the first one without it earned is the one being played.
 * Past the last numbered chapter only that it is done is known. Undefined without numbered ones. */
export function chapterNow(track: CampaignTrack | undefined) {
  const numbered = (track?.chapters ?? []).filter((c) => c.number !== undefined && c.trophy)
  const last = numbered.at(-1)
  if (!last?.number) return undefined
  const open = numbered.find((c) => !c.trophy?.earned)
  return open?.number ? { number: open.number, done: false } : { number: last.number, done: true }
}

/** Actual opening positions, not the evaluator's projected completion dates. Equal positions on
 * the same side share one group; nearby missions remain distinct. Long campaign-wide work stays
 * unplaced. DLC and unknown/ambiguous names never acquire a made-up campaign position. */
function pinGroups(game: CurrentGame, guide: GuideDetail, total: number) {
  const groups = new Map<string, CampaignPin>()
  const placed = new Set<string>()
  for (const place of guide.trophyPlaces ?? []) {
    if (!validPlace(place, total)) continue
    const matches = game.trophies.filter((t) => trophyMatches(t, place.trophy))
    if (matches.length !== 1) continue
    const trophy = matches[0]
    if (trophy.type === 'platinum' || trophy.groupId !== 'default' || placed.has(trophyKey(trophy)))
      continue
    const side = trophyKind(trophy, guide) === 'natural' ? 'story' : 'world'
    const key = `${side}:${place.from}`
    const pin = groups.get(key) ?? {
      key,
      from: place.from,
      side,
      trophies: [],
    }
    pin.trophies.push(trophy)
    groups.set(key, pin)
    placed.add(trophyKey(trophy))
  }
  const pins = [...groups.values()].sort((a, b) => a.from - b.from || a.side.localeCompare(b.side))
  return { pins, placed }
}

function validPlace(place: NonNullable<GuideDetail['trophyPlaces']>[number], total: number) {
  if (!Number.isSafeInteger(place.from) || place.from < 1 || place.from > total) return false
  if (place.to !== undefined && (!Number.isSafeInteger(place.to) || place.to < place.from))
    return false
  return !(place.from === 1 && (place.to ?? 0) >= total)
}

export function campaignTrack(game: CurrentGame) {
  const guide = game.guide
  const story = guide?.storyline
  if (
    !guide ||
    !story ||
    !Number.isSafeInteger(story.total) ||
    story.total < 1 ||
    !guide.trophyPlaces?.length
  )
    return undefined
  if (!['mission', 'chapter', 'episode', 'act', 'level'].includes(story.unit)) return undefined
  // A freely ordered world has no linear campaign to draw.
  if ('order' in story && story.order === 'free') return undefined
  const { pins, placed } = pinGroups(game, guide, story.total)
  if (!pins.length) return undefined
  const position = playerPosition(game.trophies, guide)
  const at = position ? Math.min(story.total, Math.max(1, position.at)) : undefined
  return {
    unit: story.unit,
    total: story.total,
    at,
    chapters: chaptersOf(pins, guide, story.total),
    unplaced: game.trophies.filter(
      (t) => t.groupId === 'default' && t.type !== 'platinum' && !placed.has(trophyKey(t)),
    ),
  }
}

export type CampaignTrack = NonNullable<ReturnType<typeof campaignTrack>>

/** Reach is evaluated by the shared journey engine. Unknown openings stay unknown; a server focus
 * may still recommend one, and is preserved. Counters never turn into earned trophies at 100%. */
export function campaignPanels(game: CurrentGame) {
  const { pending, next, done } = campaignOrder(game)
  const at = playerPosition(game.trophies, game.guide)?.at
  const reach = trophyReach(pending, game.trophies, game.guide)
  const now =
    done || game.guide?.unobtainable
      ? []
      : reach
          .filter(
            (r) =>
              r.trophy === next ||
              (r.from !== undefined && r.from <= (at ?? 0) + 1 && !r.keepsGoing),
          )
          .map((r) => r.trophy)
  if (next && !now.includes(next)) now.unshift(next)
  else if (next) now.sort((a, b) => Number(b === next) - Number(a === next))
  const counters = pending
    .filter(
      (t) =>
        t.progressValue != null &&
        Number.isFinite(t.progressValue) &&
        t.progressValue >= 0 &&
        t.progressTarget != null &&
        Number.isFinite(t.progressTarget) &&
        t.progressTarget > 0,
    )
    .sort(
      (a, b) =>
        (b.progressValue ?? 0) / (b.progressTarget ?? 1) -
        (a.progressValue ?? 0) / (a.progressTarget ?? 1),
    )
  return { now, counters }
}
