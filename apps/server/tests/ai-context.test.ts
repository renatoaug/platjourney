import { expect, test } from 'bun:test'
import { aiContext } from '../src/ai-context.ts'
import type { GameContext } from '../src/nexo.ts'
import { makeContext, makeTrophy, makeUser } from './api-fixtures.ts'

test('missing facts go to the service as null', () => {
  const ctx = makeContext()
  expect(aiContext(ctx, makeUser())).toEqual({
    game: ctx.game,
    title: ctx.title,
    trophies: ctx.trophies,
    guide: null,
    journeyFocus: null,
    journeyNext: null,
    groups: null,
    hoursPlayed: null,
    includeDlcProgress: false,
    owned: true,
    locale: 'pt-BR',
  })
})

test("the account's language rides along, Portuguese when none is set", () => {
  expect(aiContext(makeContext(), makeUser({ locale: 'en' })).locale).toBe('en')
  expect(aiContext(makeContext(), makeUser({ locale: null })).locale).toBe('pt-BR')
})

test('the DLC preference and hours ride along', () => {
  const ctx = makeContext({ hoursPlayed: 12 })
  const out = aiContext(ctx, makeUser({ include_dlc_progress: true }))
  expect(out.hoursPlayed).toBe(12)
  expect(out.includeDlcProgress).toBe(true)
})

test('a game outside the library goes as not owned', () => {
  expect(aiContext({ ...makeContext(), owned: false }, makeUser()).owned).toBe(false)
})

test("the journey's next trophy goes with why it was picked, where it opens and where players got it", () => {
  const trophies = [
    makeTrophy({ id: 1, name: 'História', earned: true }),
    makeTrophy({ id: 2, name: 'Boliche' }),
    makeTrophy({ id: 3, name: 'Manobras', progressValue: 11, progressTarget: 250 }),
  ]
  const guide = {
    roadmap: [{ phase: 'Fase 1', goal: '', trophies: ['História', 'Boliche', 'Manobras'] }],
    storyline: { unit: 'mission', total: 91 },
    trophyPlaces: [
      { trophy: 'História', from: 23 },
      { trophy: 'Boliche', from: 23 },
      { trophy: 'Manobras', from: 1, to: 92 },
    ],
    trophyKinds: [
      { trophy: 'História', kind: 'natural' },
      { trophy: 'Boliche', kind: 'hunt' },
      { trophy: 'Manobras', kind: 'grind' },
    ],
    trophySteps: [{ trophy: 'Boliche', step: 40, players: 5 }],
  } as unknown as GameContext['guide']
  const out = aiContext(makeContext({ trophies, guide }), makeUser())
  expect(out.journeyFocus).toBe('Boliche')
  expect(out.journeyNext).toEqual({
    trophy: 'Boliche',
    why: 'ahead',
    unit: 'mission',
    opensAt: 23,
    playersAt: 40,
    players: 5,
  })
  expect(
    aiContext({ ...makeContext({ trophies, guide }), owned: false }, makeUser()).journeyNext,
  ).toBe(null)
})
