import './env.ts'
import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import * as aiModule from '../src/ai.ts'
import { currentTag } from '../src/costs.ts'
import * as planFactsModule from '../src/plan-facts.ts'
import {
  currentPlan,
  discardPlan,
  expirePlans,
  foldProgress,
  listNames,
  NothingFits,
  oneStepPerTrophy,
  type PlanView,
  planReport,
  planSession,
  type SessionPlan,
  shapeCore,
  startPlan,
} from '../src/planner.ts'
import { registerPlugin, resetPlugins } from '../src/plugins.ts'
import * as plans from '../src/repository/session-plan.ts'
import * as titles from '../src/repository/title.ts'
import { makeContext, makeTrophy, makeUser } from './fixtures.ts'

const user = makeUser()
const ctx = makeContext({
  trophies: [
    makeTrophy({ id: 1, name: 'A', earned: true, iconUrl: 'a.png', type: 'gold' }),
    makeTrophy({ id: 2, name: 'B' }),
  ],
})
const step = (trophy: string, minutes: number) => ({
  trophy,
  minutes,
  how: `faça ${trophy}`,
  why: 'rápido',
  trick: null,
  flexible: false,
})
const plan = (over: Partial<SessionPlan> = {}): SessionPlan => ({
  game: 'game:1',
  gameName: 'Days Gone',
  minutes: 90,
  createdAt: new Date().toISOString(),
  summary: 'Plano',
  steps: [step('A', 30), step('B', 60)],
  totalMinutes: 90,
  warnings: [],
  ifTimeLeft: null,
  ...over,
})
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()
// The game context with the player's last trophy of the game this many minutes ago: they played.
const playedAgo = (m: number) => ({ ...ctx, title: { ...ctx.title, lastUpdated: minutesAgo(m) } })

afterEach(() => mock.restore())

test('a session plan is saved and ticks off what is already earned', async () => {
  let tag: unknown
  const ai = spyOn(aiModule, 'ai').mockImplementation((async () => {
    tag = currentTag()
    const { game, gameName, minutes, createdAt, ...rest } = plan()
    // Both within what a session of 90 minutes can promise: both are its core.
    return { ...rest, steps: [{ ...step('A', 30), flexible: undefined }, step('B', 20)] }
  }) as never)
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({
    ...p,
    id: 'session_plan:n',
  }))
  const view = await planSession(user, ctx, 90)
  expect(ai.mock.calls[0][0]).toBe('/plans/session')
  expect(ai.mock.calls[0][1]).toMatchObject({ minutes: 90, avoid: [] })
  expect(tag).toEqual({ user: 'user:u1', action: 'plan' })
  expect(save.mock.calls[0][1]).toMatchObject({ game: 'game:1', minutes: 90 })
  // Each step keeps its trophy's id on the plan's list, to be checked later without PSN.
  expect(save.mock.calls[0][1].steps.map((s) => [s.trophyId, s.done])).toEqual([
    [1, false],
    [2, false],
  ])
  expect(view.id).toBe('session_plan:n')
  // The trophy's own description goes with each step, for the card under its name.
  expect(view.steps.map((s) => s.detail)).toEqual(['Faça algo', 'Faça algo'])
  expect(view.steps.map((s) => [s.done, s.startsAt, s.iconUrl, s.type, s.flexible])).toEqual([
    [true, 0, 'a.png', 'gold', false],
    [false, 30, null, 'bronze', false],
  ])
  expect(view).toMatchObject({ status: 'active', doneCount: 1, nextIndex: 1 })
})

test('a plan that comes back with no steps is refused, and the one on screen stays', async () => {
  spyOn(aiModule, 'ai').mockImplementation((async () => {
    const { game, gameName, minutes, createdAt, ...rest } = plan()
    return { ...rest, steps: [] }
  }) as never)
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ id: 'session_plan:old', status: 'active' }))
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'x' }))
  await expect(planSession(user, ctx, 90)).rejects.toThrow('no steps')
  expect(close).not.toHaveBeenCalled()
  expect(save).not.toHaveBeenCalled()
})

test('when nothing fits the time asked, no plan is made and the time that would do comes back', async () => {
  spyOn(aiModule, 'ai').mockImplementation((async () => {
    const { game, gameName, minutes, createdAt, ...rest } = plan()
    return { ...rest, steps: [], fitsIn: 120 }
  }) as never)
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'x' }))
  const error = await planSession(user, ctx, 30).catch((e) => e)
  expect(error).toBeInstanceOf(NothingFits)
  expect(error.fitsIn).toBe(120)
  expect(save).not.toHaveBeenCalled()
})

// A plugin that charges each plan before the model and gives it back when the work fails.
async function credits() {
  const charged: string[] = []
  const refunded: string[] = []
  await registerPlugin({
    name: 'credits',
    register: (c) => {
      c.beforeModel(async ({ action }) => {
        charged.push(action)
      })
      c.modelFailed(async ({ action }) => {
        refunded.push(action)
      })
    },
  })
  return { charged, refunded }
}

const answer = (over: Record<string, unknown>) => {
  const { game, gameName, minutes, createdAt, ...rest } = plan()
  return { ...rest, ...over }
}

test('a plan is charged once when it is saved, and given back whenever no plan is saved', async () => {
  resetPlugins()
  const { charged, refunded } = await credits()
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'x' }))
  const ai = spyOn(aiModule, 'ai')

  // Saved: charged, never given back.
  ai.mockResolvedValueOnce(answer({ steps: [step('B', 20)] }) as never)
  await planSession(user, ctx, 90)
  expect([charged, refunded]).toEqual([['plan'], []])

  // Nothing fits the time: no plan, so the charge goes back.
  ai.mockResolvedValueOnce(answer({ steps: [], fitsIn: 120 }) as never)
  expect(await planSession(user, ctx, 30).catch((e) => e)).toBeInstanceOf(NothingFits)
  expect(refunded).toEqual(['plan'])

  // An answer with no steps left after shaping: no plan, given back.
  ai.mockResolvedValueOnce(answer({ steps: [] }) as never)
  await expect(planSession(user, ctx, 90)).rejects.toThrow('no steps')
  expect(refunded).toEqual(['plan', 'plan'])

  // The plan could not be saved: given back.
  ai.mockResolvedValueOnce(answer({ steps: [step('B', 20)] }) as never)
  save.mockRejectedValueOnce(new Error('db down'))
  await expect(planSession(user, ctx, 90)).rejects.toThrow('db down')
  expect(charged).toEqual(['plan', 'plan', 'plan', 'plan'])
  expect(refunded).toEqual(['plan', 'plan', 'plan'])
  resetPlugins()
})

test('a progress plan is saved with its partial steps and says how long would promise a trophy', async () => {
  spyOn(aiModule, 'ai').mockResolvedValue(
    answer({
      summary: 'Avance nos veículos',
      steps: [
        { ...step('B', 25), partial: true, earns: false, core: true },
        { ...step('A', 10), partial: true, earns: false, core: false },
      ],
      totalMinutes: 35,
      fitsIn: 120,
    }) as never,
  )
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'x' }))
  const view = await planSession(user, ctx, 30)
  // Both progress steps stay (none pops, so none is folded into another).
  expect(save.mock.calls[0][1].steps.map((s) => [s.trophy, s.partial, s.core])).toEqual([
    ['B', true, true],
    ['A', true, false],
  ])
  expect(save.mock.calls[0][1]).not.toHaveProperty('fitsIn')
  expect(view.fitsIn).toBe(120)
})

test("each step keeps the chance the AI service gave it, for the panel's analysis", async () => {
  spyOn(aiModule, 'ai').mockImplementation((async () => {
    const { game, gameName, minutes, createdAt, ...rest } = plan()
    return {
      ...rest,
      steps: [
        { ...step('A', 30), chance: 0.8 },
        { ...step('B', 20), chance: 0.6 },
      ],
    }
  }) as never)
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'x' }))
  await planSession(user, ctx, 90)
  expect(save.mock.calls[0][1].steps.map((s) => s.chance)).toEqual([0.8, 0.6])
})

test('asking again while a route of the game is on asks the model for another way', async () => {
  const ai = spyOn(aiModule, 'ai').mockImplementation((async () => {
    const { game, gameName, minutes, createdAt, ...rest } = plan()
    return rest
  }) as never)
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ id: 'session_plan:old', status: 'active' }))
  spyOn(plans, 'closePlan').mockResolvedValue()
  spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'session_plan:n' }))
  await planSession(user, ctx, 90)
  expect(ai.mock.calls[0][1]).toMatchObject({ avoid: ['A', 'B'] })
})

test('a longer session after a progress one keeps its trophies: that is where they can pop', async () => {
  const ai = spyOn(aiModule, 'ai').mockResolvedValue(answer({}) as never)
  const progress = plan({
    id: 'session_plan:old',
    status: 'active',
    minutes: 30,
    steps: [{ ...step('B', 25), partial: true }, step('A', 5)],
  })
  spyOn(plans, 'activePlan').mockResolvedValue(progress)
  spyOn(plans, 'closePlan').mockResolvedValue()
  spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'session_plan:n' }))
  await planSession(user, ctx, 120)
  expect(ai.mock.calls[0][1]).toMatchObject({ avoid: ['A'] })
  // Asked again with the same time, it is another way: every trophy changes.
  await planSession(user, ctx, 30)
  expect(ai.mock.calls[1][1]).toMatchObject({ avoid: ['B', 'A'] })
})

test('there is no plan when none is stored, it is for another game or it is old', async () => {
  const get = spyOn(plans, 'activePlan')
  get.mockResolvedValueOnce(undefined)
  expect(await currentPlan(user, ctx)).toBeNull()
  get.mockResolvedValueOnce(plan({ game: 'game:2' }))
  expect(await currentPlan(user, ctx)).toBeNull()
  const old = 90 + 60 + 20 * 60 + 2
  get.mockResolvedValueOnce(plan({ createdAt: minutesAgo(old) }))
  expect(await currentPlan(user, playedAgo(old - 1))).toBeNull()
})

test('a plan past its time stays as an expired recap', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ createdAt: minutesAgo(200) }))
  expect(await currentPlan(user, playedAgo(199))).toMatchObject({
    status: 'expired',
    nextIndex: -1,
  })
})

test('a plan the player has not played yet waits for the sitting, up to a day', async () => {
  const get = spyOn(plans, 'activePlan')
  // Made 200 minutes ago, no trophy of the game since: still on, until a day after it was made.
  get.mockResolvedValueOnce(plan({ createdAt: minutesAgo(200) }))
  const waiting = await currentPlan(user, ctx)
  expect(waiting).toMatchObject({ status: 'active', nextIndex: 1, started: false })
  expect(new Date(waiting?.expiresAt ?? 0).getTime()).toBeGreaterThan(Date.now() + 20 * 3_600_000)
  // Played ten minutes ago: the time counts from that play, with its grace.
  get.mockResolvedValueOnce(plan({ createdAt: minutesAgo(200) }))
  expect(await currentPlan(user, playedAgo(10))).toMatchObject({ status: 'active', started: true })
})

test('a plan with every step earned is done', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ steps: [step('A', 30)] }))
  expect(await currentPlan(user, ctx)).toMatchObject({
    status: 'done',
    doneCount: 1,
    nextIndex: -1,
  })
})

test('a plan is done by what the session is for: an extra left undone does not keep it open', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(
    plan({ steps: [step('A', 30), { ...step('B', 20), core: false }] }),
  )
  const view = await currentPlan(user, ctx)
  expect(view).toMatchObject({ status: 'done', coreCount: 1, coreDone: 1, doneCount: 1 })
  expect(view?.steps.map((s) => s.core)).toEqual([true, false])
  // With the extra as the only step earned, the route is still on.
  spyOn(plans, 'activePlan').mockResolvedValue(
    plan({ steps: [{ ...step('A', 30), core: false }, step('B', 20)] }),
  )
  expect(await currentPlan(user, playedAgo(5))).toMatchObject({
    status: 'active',
    coreCount: 1,
    coreDone: 0,
    doneCount: 1,
  })
})

test('the extras go after what the session is for, and the routes so far reach the model', async () => {
  const ai = spyOn(aiModule, 'ai').mockImplementation((async () => {
    const { game, gameName, minutes, createdAt, ...rest } = plan()
    return {
      ...rest,
      steps: [
        { ...step('B', 20), core: false },
        { ...step('A', 30), core: true },
      ],
    }
  }) as never)
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'p:1' }))
  const history = { outcomes: [{ trophy: 'B', offered: 4, done: 0 }], missed: ['B'] }
  const read = spyOn(plans, 'planHistory').mockResolvedValue(history)
  await planSession(user, ctx, 60)
  expect(save.mock.calls[0][1].steps.map((s) => [s.trophy, s.core])).toEqual([
    ['A', true],
    ['B', false],
  ])
  expect(ai.mock.calls[0][1]).toMatchObject({ history })
  // The journey's route travels too: the plan follows it instead of choosing on its own.
  expect(ai.mock.calls[0][1]).toMatchObject({ journey: { route: ['B'], times: [] } })
  // No closed route of the game yet, or a failed read: the model is asked without it.
  read.mockResolvedValue({ outcomes: [], missed: [] })
  await planSession(user, ctx, 60)
  expect(ai.mock.calls[1][1]).not.toHaveProperty('history')
  read.mockRejectedValue(new Error('db'))
  spyOn(planFactsModule, 'planFacts').mockRejectedValue(new Error('db'))
  await planSession(user, ctx, 60)
  expect(ai.mock.calls[2][1]).not.toHaveProperty('history')
  expect(ai.mock.calls[2][1]).not.toHaveProperty('journey')
})

test("a step named as the list's line goes under the trophy's own name", () => {
  const list = [makeTrophy({ id: 1, name: 'Um médico!', nameEn: 'Medic!' })]
  const fixed = listNames([step('Um médico! (Medic!)', 10), step('Outro (Other)', 5)], list)
  // One that matches no trophy is left as the model wrote it.
  expect(fixed.map((s) => s.trophy)).toEqual(['Um médico!', 'Outro (Other)'])
})

test('the core is held to what a session can promise, whatever the model marked', () => {
  const marks = (steps: { core?: boolean }[]) => steps.map((s) => s.core !== false)
  // Four steps all marked as the core, filling the two hours: the first two fit 60% of it.
  const all = [step('A', 10), step('B', 15), step('C', 15), step('D', 80)]
  expect(marks(shapeCore(all, 120))).toEqual([true, true, true, false])
  // Three at most, even when more would fit.
  const short = [step('A', 5), step('B', 5), step('C', 5), step('D', 5)]
  expect(marks(shapeCore(short, 120))).toEqual([true, true, true, false])
  // A step past the share closes the core: a later short one does not jump back in.
  expect(marks(shapeCore([step('A', 30), step('B', 60), step('C', 5)], 120))).toEqual([
    true,
    false,
    false,
  ])
  // The first step always counts, and a short session promises one.
  expect(marks(shapeCore([step('A', 100), step('B', 10)], 120))).toEqual([true, false])
  expect(marks(shapeCore([step('A', 10), step('B', 10)], 30))).toEqual([true, false])
  // A first step longer than the session itself (40 minutes asked for 30) is still the goal, but
  // as progress: the plan does not promise the trophy pops. One that fits is promised whole.
  const long = shapeCore([step('A', 40), step('B', 10)], 30)
  expect(long.map((s) => [s.core !== false, s.partial === true])).toEqual([
    [true, true],
    [false, false],
  ])
  expect(shapeCore([step('A', 30)], 30)[0].partial).toBeUndefined()
  expect(shapeCore([step('A', 100), step('B', 10)], 120)[0].partial).toBeUndefined()
  // What the model already left as an extra stays one, after the core.
  const mixed = [{ ...step('X', 10), core: false }, step('A', 10)]
  expect(shapeCore(mixed, 120).map((s) => [s.trophy, s.core !== false])).toEqual([
    ['A', true],
    ['X', false],
  ])
})

test('without a game context nothing is ticked off', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan())
  const view = (await currentPlan(user)) as PlanView
  expect(view.doneCount).toBe(0)
  expect(view.steps[0].iconUrl).toBeNull()
})

test('ending a running session keeps the plan as ended, with the steps done by then', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ id: 'session_plan:p' }))
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  expect(await discardPlan(user, ctx)).toEqual({ id: 'session_plan:p', askReason: false })
  expect(close.mock.calls[0][1]).toBe('ended')
  expect(close.mock.calls[0][2].map((s) => [s.trophy, s.done])).toEqual([
    ['A', true],
    ['B', false],
  ])
})

test('dismissing a plan that is over dates it to when its time ran out', async () => {
  const createdAt = minutesAgo(500)
  spyOn(plans, 'activePlan').mockResolvedValue(
    plan({ id: 'session_plan:p', createdAt, status: 'expired' }),
  )
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  await discardPlan(user, playedAgo(499))
  expect(close.mock.calls[0][1]).toBe('dismissed')
  expect(close.mock.calls[0][3]).toEqual(new Date(new Date(createdAt).getTime() + 150 * 60_000))
})

test('a plan closed with no step done asks why, and nothing on screen closes nothing', async () => {
  const get = spyOn(plans, 'activePlan')
  spyOn(plans, 'closePlan').mockResolvedValue()
  get.mockResolvedValueOnce(plan({ id: 'session_plan:p', steps: [step('B', 60)] }))
  expect(await discardPlan(user, ctx)).toEqual({ id: 'session_plan:p', askReason: true })
  get.mockResolvedValueOnce(undefined)
  expect(await discardPlan(user, ctx)).toBeNull()
})

test('a new plan replaces the active one, which keeps its steps done', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ id: 'session_plan:old', status: 'active' }))
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => ({ ...p, id: 'session_plan:new' }))
  const saved = await startPlan(user, plan(), ctx)
  expect(close.mock.calls[0].slice(0, 2)).toEqual(['session_plan:old', 'replaced'])
  expect(saved.id).toBe('session_plan:new')
})

test('a trophy split across steps becomes one step, where it first came', async () => {
  const split = [
    { ...step('B', 10), how: 'pegue o souvenir 16', trick: 'atrás da porta' },
    step('A', 20),
    { ...step('B', 15), how: 'pegue o souvenir 17', flexible: true },
  ]
  expect(oneStepPerTrophy(split)).toEqual([
    {
      ...step('B', 25),
      how: 'pegue o souvenir 16 pegue o souvenir 17',
      trick: 'atrás da porta',
      flexible: false,
    },
    step('A', 20),
  ])
  spyOn(plans, 'activePlan').mockResolvedValue(undefined)
  const save = spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => p)
  await startPlan(user, plan({ steps: split }), ctx)
  expect(save.mock.calls[0][1].steps.map((s) => [s.trophy, s.minutes, s.trophyId])).toEqual([
    ['B', 25, 2],
    ['A', 20, 1],
  ])
})

test('a step that only moves a trophy forward goes inside the next step whose trophy pops', () => {
  const trophies = [
    makeTrophy({ id: 2, name: 'B' }),
    makeTrophy({ id: 3, name: 'Exploradora', detail: 'Abra todos os baús secretos' }),
  ]
  const folded = foldProgress(
    [
      { ...step('Exploradora', 10), how: 'baú secreto 8 no pátio', earns: false },
      step('B', 30),
      { ...step('Pena', 5), how: 'pena 6 na torre', earns: false },
    ],
    trophies,
  )
  expect(folded.map((s) => [s.trophy, s.minutes])).toEqual([['B', 45]])
  expect(folded[0].how).toBe(
    [
      'faça B',
      'Para o troféu **Exploradora** (Abra todos os baús secretos), que não sai nesta sessão: baú secreto 8 no pátio',
      'Para o troféu **Pena**, que não sai nesta sessão: pena 6 na torre',
    ].join('\n\n'),
  )
  // With no trophy popping at all, the steps stay as they came.
  const none = [{ ...step('Exploradora', 10), earns: false }]
  expect(foldProgress(none, trophies)).toBe(none)
})

test('an expired recap is not touched by a new plan', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ id: 'session_plan:old', status: 'expired' }))
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  spyOn(plans, 'savePlan').mockImplementation(async (_u, p) => p)
  await startPlan(user, plan(), ctx)
  expect(close).not.toHaveBeenCalled()
})

test('the hourly check expires plans past their time, ticking steps from the stored trophies', async () => {
  const late = plan({
    id: 'session_plan:late',
    createdAt: minutesAgo(151),
    npCommunicationId: 'NPWR1',
    steps: [
      { ...step('A', 30), trophyId: 1 },
      { ...step('B', 60), trophyId: 2 },
    ],
  })
  spyOn(plans, 'activePlans').mockResolvedValue([
    { ...late, user: 'user:u1' },
    { ...plan({ id: 'session_plan:now' }), user: 'user:u2' },
  ])
  spyOn(titles, 'getTitle').mockResolvedValue({
    earned_ids: [2],
    last_updated_at: minutesAgo(150),
  } as never)
  spyOn(plans, 'expiredSince').mockResolvedValue([])
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  expect(await expirePlans()).toBe(1)
  expect(close.mock.calls[0][0]).toBe('session_plan:late')
  expect(close.mock.calls[0][1]).toBe('expired')
  expect(close.mock.calls[0][2].map((s) => s.done)).toEqual([false, true])
})

test('the report shows durations, done steps, tricks, warnings and spare time', () => {
  const view: PlanView = {
    ...plan({ minutes: 125, warnings: ['Salve antes'], ifTimeLeft: 'Colete penas' }),
    steps: [
      {
        ...step('A', 45),
        trick: 'pule',
        done: true,
        core: true,
        startsAt: 0,
        iconUrl: null,
        type: null,
        detail: null,
        nameEn: null,
        detailEn: null,
      },
      {
        ...step('B', 60),
        done: false,
        core: true,
        startsAt: 45,
        iconUrl: null,
        type: null,
        detail: null,
        nameEn: null,
        detailEn: null,
      },
    ],
    doneCount: 1,
    coreCount: 2,
    coreDone: 1,
    status: 'active',
    nextIndex: 1,
    expiresAt: '',
    started: true,
  }
  expect(planReport(view)).toBe(
    [
      '**Plano de 2h05: Days Gone**',
      'Plano',
      '',
      '1. ✅ **A** (~45min)\n   faça A\n   Macete: pule',
      '2. **B** (~1h)\n   faça B',
      '',
      '⚠️ Salve antes',
      '',
      'Se sobrar tempo: Colete penas',
    ].join('\n'),
  )
})

test('the demo plan never expires and is always the one being played', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(plan({ createdAt: '2020-01-01T00:00:00Z' }))
  const view = await currentPlan(makeUser({ demo: true }), ctx)
  expect(view).toMatchObject({ status: 'active', doneCount: 1, nextIndex: 1 })
  expect(await currentPlan(makeUser(), ctx)).toBeNull()
})

test('a plan not played yet is not expired by the hourly check before a day', async () => {
  spyOn(plans, 'activePlans').mockResolvedValue([
    {
      ...plan({ id: 'session_plan:w', createdAt: minutesAgo(300), npCommunicationId: 'NPWR1' }),
      user: 'user:u1',
    },
  ])
  spyOn(titles, 'getTitle').mockResolvedValue({
    earned_ids: [],
    last_updated_at: minutesAgo(400),
  } as never)
  spyOn(plans, 'expiredSince').mockResolvedValue([])
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  expect(await expirePlans()).toBe(0)
  expect(close).not.toHaveBeenCalled()
})

test('a trophy that lands after a plan expired still ticks its step off', async () => {
  spyOn(plans, 'activePlans').mockResolvedValue([])
  spyOn(plans, 'expiredSince').mockResolvedValue([
    {
      ...plan({
        id: 'session_plan:e',
        status: 'expired',
        npCommunicationId: 'NPWR1',
        steps: [
          { ...step('A', 30), trophyId: 1, done: false },
          { ...step('B', 60), trophyId: 2, done: false },
        ],
      }),
      user: 'user:u1',
    },
  ])
  spyOn(titles, 'getTitle').mockResolvedValue({ earned_ids: [1] } as never)
  const set = spyOn(plans, 'setPlanSteps').mockResolvedValue()
  await expirePlans()
  expect(set.mock.calls[0][0]).toBe('session_plan:e')
  expect(set.mock.calls[0][1].map((s) => s.done)).toEqual([true, false])
})

test('discarding a selected journey never closes another game’s active plan', async () => {
  spyOn(plans, 'activePlan').mockResolvedValue(
    plan({ id: 'session_plan:other', game: 'game:other' }),
  )
  const close = spyOn(plans, 'closePlan').mockResolvedValue()
  expect(await discardPlan(user, ctx)).toBeNull()
  expect(close).not.toHaveBeenCalled()
})
