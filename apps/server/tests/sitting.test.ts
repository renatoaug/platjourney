import { expect, test } from 'bun:test'
import type { Guide } from '../src/guide.ts'
import {
  AWAY_GAP_MS,
  isHardest,
  isLaborious,
  joined,
  LONG_COUNTER,
  NO_SITTING,
  RARE_NOTICE_RATE,
  SITTING_GAP_MS,
  sittingOver,
  sittingTrophies,
  standout,
  startsAnother,
  worthRecap,
} from '../src/sitting.ts'
import { makeTrophy } from './fixtures.ts'

const NOW = Date.parse('2026-06-01T20:00:00Z')
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const list = [
  makeTrophy({ id: 1, name: 'Comum', earnedRate: 60 }),
  makeTrophy({ id: 2, name: 'Rara', earnedRate: 8 }),
  makeTrophy({ id: 3, name: 'Platina', type: 'platinum', earnedRate: 1 }),
  makeTrophy({ id: 4, name: 'Pacote', groupId: '001', earnedRate: 3 }),
]
const guide = (over: Partial<Guide>) => over as Guide

test('the hardest: the guide’s pick (its tips tab), or under the rare line', () => {
  const ctx = { trophies: list }
  // The rarest of the list alone is not enough: the guide names the hardest.
  expect(isHardest(ctx, list[1])).toBe(false)
  expect(isHardest(ctx, list[0])).toBe(false)
  // The platinum has its own reason.
  expect(isHardest(ctx, list[2])).toBe(false)
  const rare = makeTrophy({ id: 5, groupId: '001', earnedRate: RARE_NOTICE_RATE - 0.5 })
  expect(isHardest(ctx, rare)).toBe(true)
  // A rate PSN does not give says nothing.
  expect(isHardest(ctx, makeTrophy({ id: 6, earnedRate: 0 }))).toBe(false)
  const picked = { trophies: list, guide: guide({ hardest: { trophy: 'comum', why: '' } }) }
  expect(isHardest(picked, list[0])).toBe(true)
})

test('the most laborious: a grind, the guide’s most tedious, or a long counter not called natural', () => {
  const counter = makeTrophy({ name: 'Cem', progressTarget: LONG_COUNTER })
  expect(isLaborious({}, counter)).toBe(true)
  expect(isLaborious({}, makeTrophy({ progressTarget: LONG_COUNTER - 1 }))).toBe(false)
  const natural = guide({ trophyKinds: [{ trophy: 'Cem', kind: 'natural' }] })
  expect(isLaborious({ guide: natural }, counter)).toBe(false)
  const grind = guide({ trophyKinds: [{ trophy: 'First', kind: 'grind' }] })
  expect(isLaborious({ guide: grind }, makeTrophy())).toBe(true)
  const tedious = guide({ mostTedious: { trophy: 'Primeiro', why: '' } })
  expect(isLaborious({ guide: tedious }, makeTrophy())).toBe(true)
  expect(isLaborious({ guide: tedious }, makeTrophy({ type: 'platinum' }))).toBe(false)
})

test('a trophy stands out for one reason, or none', () => {
  const ctx = { trophies: list }
  expect(standout(ctx, list[2])).toBe('platinum')
  expect(
    standout({ trophies: list, guide: guide({ hardest: { trophy: 'Rara', why: '' } }) }, list[1]),
  ).toBe('hardest')
  expect(standout(ctx, makeTrophy({ id: 7, progressTarget: 50 }))).toBe('laborious')
  expect(standout(ctx, list[0])).toBeUndefined()
})

test('a sitting goes quiet after the gap, or sooner with the player out of the game', () => {
  const trophies = [makeTrophy({ id: 1, earned: true, earnedAt: at(AWAY_GAP_MS + 60_000) })]
  const sitting = { ids: [1], told: [] }
  expect(sittingOver({ trophies }, sitting, true, NOW)).toBe(false)
  expect(sittingOver({ trophies }, sitting, false, NOW)).toBe(true)
  const long = [makeTrophy({ id: 1, earned: true, earnedAt: at(SITTING_GAP_MS) })]
  expect(sittingOver({ trophies: long }, sitting, true, NOW)).toBe(true)
  // Trophies the list has no time for would never close: they close now.
  expect(sittingOver({ trophies: [makeTrophy({ id: 1 })] }, sitting, true, NOW)).toBe(true)
})

test('trophies after a long pause begin another sitting', () => {
  const trophies = [
    makeTrophy({ id: 1, earned: true, earnedAt: at(SITTING_GAP_MS + 120_000) }),
    makeTrophy({ id: 2, earned: true, earnedAt: at(60_000) }),
    makeTrophy({ id: 3, earned: true, earnedAt: at(SITTING_GAP_MS - 60_000) }),
  ]
  expect(startsAnother({ trophies }, { ids: [1], told: [] }, [trophies[1]])).toBe(true)
  expect(startsAnother({ trophies }, { ids: [3], told: [] }, [trophies[1]])).toBe(false)
})

test('a sitting keeps every trophy once, knows the told ones, and lists them as they popped', () => {
  const a = makeTrophy({ id: 1, earned: true, earnedAt: at(10_000) })
  const b = makeTrophy({ id: 2, earned: true, earnedAt: at(20_000) })
  const one = joined(NO_SITTING, [a], [])
  expect(worthRecap(one)).toBe(true)
  const both = joined(one, [a, b], [b])
  expect(both).toEqual({ ids: [1, 2], told: [2] })
  expect(sittingTrophies({ trophies: [a, b] }, both).map((t) => t.id)).toEqual([2, 1])
  expect(worthRecap(joined(NO_SITTING, [b], [b]))).toBe(false)
})
