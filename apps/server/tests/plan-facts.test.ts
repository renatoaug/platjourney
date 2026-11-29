import './env.ts'
import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { type PlacedGuide, playerPosition, routeAhead } from '../../../shared/journey/places.ts'
import { trophyTimes } from '../../../shared/journey/times.ts'
import { journeyRoute, planFacts } from '../src/plan-facts.ts'
import * as steps from '../src/player-steps.ts'
import { makeContext, makeTitle, makeTrophy } from './fixtures.ts'

afterEach(() => mock.restore())

const at = (hour: number, minute = 0) =>
  new Date(Date.UTC(2026, 10, 20, hour, minute)).toISOString()

test('a trophy takes the median minutes after the one before it, in the same sitting', () => {
  const unlocks = [
    // Three players earn 2 after 1 in one sitting: 20, 30 and 40 minutes later.
    { user: 'a', trophyId: 1, at: at(10) },
    { user: 'a', trophyId: 2, at: at(10, 20) },
    { user: 'b', trophyId: 1, at: at(10) },
    { user: 'b', trophyId: 2, at: at(10, 30) },
    { user: 'c', trophyId: 1, at: at(10) },
    { user: 'c', trophyId: 2, at: at(10, 40) },
    // A fourth comes back the next day: another sitting, so no minutes, but it counts in the share.
    { user: 'd', trophyId: 1, at: at(1) },
    { user: 'd', trophyId: 2, at: at(23) },
    // Too few players to say anything about trophy 3.
    { user: 'a', trophyId: 3, at: at(11) },
  ]
  expect(trophyTimes(unlocks)).toEqual([
    { trophyId: 2, minutes: 30, players: 3, sameSitting: 0.75 },
  ])
  expect(trophyTimes([])).toEqual([])
})

const guide: PlacedGuide = {
  storyline: { unit: 'mission', total: 10 },
  trophyPlaces: [
    { trophy: 'Um', from: 1 },
    { trophy: 'Três', from: 3 },
    { trophy: 'Cinco', from: 5 },
    { trophy: 'Oito', from: 8 },
  ],
}
const placed = [
  makeTrophy({ id: 1, name: 'Um' }),
  makeTrophy({ id: 3, name: 'Três' }),
  makeTrophy({ id: 5, name: 'Cinco', earned: true }),
  makeTrophy({ id: 8, name: 'Oito' }),
]

test('the route walks ahead of the player first, then what was left behind', () => {
  const open = placed.filter((t) => !t.earned)
  expect(routeAhead(open, placed, guide).map((t) => t.name)).toEqual(['Oito', 'Um', 'Três'])
  expect(playerPosition(placed, guide)).toEqual({ unit: 'mission', at: 5, total: 10 })
  // A guide that places nothing leaves the order as given and tells no position.
  expect(routeAhead(open, placed, null).map((t) => t.name)).toEqual(['Um', 'Três', 'Oito'])
  expect(playerPosition(placed, null)).toBeUndefined()
})

test("the plan's route is the journey's: the focus first, then the roadmap's order", () => {
  const ctx = makeContext({
    trophies: [
      makeTrophy({ id: 1, name: 'A', earned: true }),
      makeTrophy({ id: 2, name: 'B' }),
      makeTrophy({ id: 3, name: 'C' }),
      makeTrophy({ id: 4, name: 'Fora do guia' }),
      makeTrophy({ id: 5, name: 'Platina', type: 'platinum' }),
      makeTrophy({ id: 6, name: 'Extra', groupId: '001' }),
    ],
    guide: {
      roadmap: [
        { phase: 'Fase 1', trophies: ['A', 'C'] },
        { phase: 'Fase 2', trophies: ['B'] },
      ],
    },
  } as never)
  // The platinum and the DLC stay out; a trophy the roadmap does not name goes last.
  expect(journeyRoute(ctx)).toEqual(['C', 'B', 'Fora do guia'])
})

test('the facts carry the real times of the trophies still open, by name', async () => {
  const ctx = makeContext({
    title: makeTitle({ npCommunicationId: 'NPWR1' }),
    trophies: [makeTrophy({ id: 1, name: 'A', earned: true }), makeTrophy({ id: 2, name: 'B' })],
  })
  spyOn(steps, 'listUnlocks').mockResolvedValue(
    ['a', 'b', 'c'].flatMap((user) => [
      { user, trophyId: 1, at: at(10) },
      { user, trophyId: 2, at: at(10, 45) },
    ]),
  )
  expect(await planFacts(ctx)).toEqual({
    route: ['B'],
    times: [{ trophy: 'B', minutes: 45, players: 3, sameSitting: 1 }],
  })
})
