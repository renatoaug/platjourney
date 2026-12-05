/** How long trophies take, from players' unlock times: for each trophy, the minutes between the
 * trophy a player earned before it and this one, when both fell in the same sitting. It measures a
 * stretch of play, not the whole road to the trophy, and that is what a session plan needs: how far
 * the next trophy is from the last one. */
import type { Unlock } from './places.ts'

/** A pause longer than this between two trophies is another sitting, not time played. */
export const SITTING_GAP_MS = 4 * 60 * 60_000
/** Fewer players than this say nothing: one long night would set the time. */
const MIN_PLAYERS = 3

export interface TrophyTime {
  trophyId: number
  /** The median minutes after the trophy before it, among the players who got both in one sitting.
   * It counts whatever else they played in between, so for a trophy done on the way it runs long. */
  minutes: number
  /** The fastest quarter of those players (25th percentile): close to going straight for it. */
  quick: number
  /** How many players that median comes from. */
  players: number
  /** Of the players who earned it after another trophy, the share that did within the sitting. */
  sameSitting: number
}

const quantile = (sorted: number[], q: number) => sorted[Math.floor(q * (sorted.length - 1))]

const median = (sorted: number[]) => {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** The time of each trophy enough players earned in the same sitting as the one before it. */
export function trophyTimes(unlocks: Unlock[]): TrophyTime[] {
  const byUser = new Map<string, { id: number; at: number }[]>()
  for (const u of unlocks) {
    const list = byUser.get(u.user) ?? []
    list.push({ id: u.trophyId, at: Date.parse(u.at) })
    byUser.set(u.user, list)
  }
  const within = new Map<number, number[]>()
  const after = new Map<number, number>()
  for (const list of byUser.values()) {
    list.sort((a, b) => a.at - b.at)
    for (let i = 1; i < list.length; i++) {
      const gap = list[i].at - list[i - 1].at
      if (!(gap >= 0)) continue
      after.set(list[i].id, (after.get(list[i].id) ?? 0) + 1)
      if (gap > SITTING_GAP_MS) continue
      const minutes = within.get(list[i].id) ?? []
      minutes.push(gap / 60_000)
      within.set(list[i].id, minutes)
    }
  }
  return [...within]
    .filter(([, minutes]) => minutes.length >= MIN_PLAYERS)
    .map(([trophyId, minutes]) => ({
      trophyId,
      minutes: Math.max(1, Math.round(median(minutes.sort((a, b) => a - b)))),
      quick: Math.max(1, Math.round(quantile(minutes, 0.25))),
      players: minutes.length,
      sameSitting: minutes.length / (after.get(trophyId) ?? minutes.length),
    }))
}
