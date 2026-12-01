import './env.ts'
import { expect, test } from 'bun:test'
import { todaysFocus } from '../src/focus.ts'
import type { GameContext } from '../src/nexo.ts'
import { makeContext, makeTrophy } from './fixtures.ts'

const guide = {
  roadmap: [{ phase: 'Fase 1 — Mundo aberto', goal: '', trophies: ['Manobras', 'Pau', 'WAiNK'] }],
} as unknown as GameContext['guide']

test('a long grind is never the next step while something shorter is open', () => {
  // GTA VI: 11 of 250 stunts, 5 of 9 activities, 2 of 100 scans; the activities are next.
  const trophies = [
    makeTrophy({ id: 1, name: 'Manobras', progressValue: 11, progressTarget: 250 }),
    makeTrophy({ id: 2, name: 'Pau', progressValue: 5, progressTarget: 9 }),
    makeTrophy({ id: 3, name: 'WAiNK', progressValue: 2, progressTarget: 100 }),
  ]
  const focus = todaysFocus(makeContext({ trophies, guide }))
  expect(focus.trophy?.name).toBe('Pau')
  expect(focus.why).toBe('order')
})

test('a grind almost done is next, and with only grinds left the first of them is', () => {
  const almost = [
    makeTrophy({ id: 1, name: 'Manobras', progressValue: 230, progressTarget: 250 }),
    makeTrophy({ id: 2, name: 'Pau', progressValue: 5, progressTarget: 9 }),
  ]
  expect(todaysFocus(makeContext({ trophies: almost, guide }))).toMatchObject({
    trophy: { name: 'Manobras' },
    why: 'almost',
  })
  const grinds = [
    makeTrophy({ id: 1, name: 'Manobras', progressValue: 11, progressTarget: 250 }),
    makeTrophy({ id: 3, name: 'WAiNK', progressValue: 2, progressTarget: 100 }),
  ]
  expect(todaysFocus(makeContext({ trophies: grinds, guide })).trophy?.name).toBe('Manobras')
})

test('a missable in the first open phase says so', () => {
  const trophies = [makeTrophy({ id: 1, name: 'Manobras' }), makeTrophy({ id: 2, name: 'Pau' })]
  const withMissable = { ...guide, missables: [{ trophy: 'Pau', when: 'antes do fim' }] }
  expect(
    todaysFocus(makeContext({ trophies, guide: withMissable as GameContext['guide'] })),
  ).toMatchObject({ trophy: { name: 'Pau' }, why: 'missable' })
})
