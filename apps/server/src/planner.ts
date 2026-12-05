import { ai } from './ai.ts'
import { aiContext } from './ai-context.ts'
import { tagged } from './costs.ts'
import { isDemo } from './demo.ts'
import { DEFAULT_LOCALE, defineMessages, Language, type Locale, translator } from './i18n.ts'
import type { GameContext } from './nexo.ts'
import { planFacts } from './plan-facts.ts'
import { aroundModel } from './plugins.ts'
import type { TrophyStatus } from './psn.ts'
import type { AssistantKey } from './repository/activity.ts'
import {
  activePlan,
  activePlans,
  closePlan,
  expiredSince,
  planHistory,
  savePlan,
  setPlanSteps,
} from './repository/session-plan.ts'
import { getTitle } from './repository/title.ts'
import type { User } from './repository/user.ts'

const messages = defineMessages({
  [Language.PtBR]: {
    title: '**Plano de {duration}: {game}**',
    trick: 'Macete: {trick}',
    ifTimeLeft: 'Se sobrar tempo: {text}',
  },
  [Language.En]: {
    title: '**{duration} plan: {game}**',
    trick: 'Trick: {trick}',
    ifTimeLeft: 'If you have time left: {text}',
  },
})

export interface PlanStep {
  trophy: string
  minutes: number
  how: string
  why: string
  trick: string | null
  // true when the step can be done at any point of the session (a grind, a
  // purchase); false when it only opens after the steps before it.
  flexible: boolean
  // false when the step only moves its trophy forward (a few items of a collectible total): it is
  // folded into a step whose trophy pops this session. Absent means it pops.
  earns?: boolean
  // false for an extra, done only if time is left; the others are what the session is for, and the
  // plan is done when they are. Absent (older plans, an assistant's) means it counts.
  core?: boolean
  // true when the step alone takes longer than the session: the goal is to move its trophy
  // forward, and the plan does not promise it pops.
  partial?: boolean
  // The chance the trophy pops this session, as the AI service weighed it when it chose the step;
  // absent when the model chose (older plans, the decision model off, an assistant's plan).
  chance?: number
  // The trophy's id on the plan's PSN list, to check it later without PSN; absent on old plans.
  trophyId?: number | null
  // Earned by the time the plan ended; false while it is on screen.
  done?: boolean
}

// How a plan left the screen: the player ended the session early, closed it once it was over, made
// a new one, or let its time run out.
export type PlanEnd = 'ended' | 'dismissed' | 'replaced' | 'expired'
export const PLAN_REASONS = ['not_useful', 'too_long', 'other_game', 'no_time'] as const
export type PlanReason = (typeof PLAN_REASONS)[number]

export interface SessionPlan {
  id?: string
  game: string
  gameName: string
  minutes: number
  createdAt: string
  summary: string
  steps: PlanStep[]
  totalMinutes: number
  warnings: string[]
  ifTimeLeft: string | null
  /** A plan an assistant connected through MCP made (save_session_plan): which one. */
  assistant?: AssistantKey
  /** The PSN trophy list the steps' trophy ids belong to. */
  npCommunicationId?: string | null
  status?: 'active' | PlanEnd
  endedAt?: string | null
  reason?: PlanReason | null
}

export type PlanStatus = 'active' | 'done' | 'expired'

export interface PlanView extends Omit<SessionPlan, 'status'> {
  steps: (PlanStep & {
    done: boolean
    core: boolean
    startsAt: number
    iconUrl: string | null
    type: string | null
    detail: string | null
    // The trophy's English name and description: the page shows the player's language.
    nameEn: string | null
    detailEn: string | null
  })[]
  doneCount: number
  /** The steps the session is for, and how many of them are done: the plan is done by these. */
  coreCount: number
  coreDone: number
  status: PlanStatus
  // Index of the step to play now, or -1 when nothing is left.
  nextIndex: number
  expiresAt: string
  // Whether the player has earned a trophy of the game since the plan was made; until then it waits.
  started: boolean
  // On a progress plan just made: the shortest session in which a trophy can be promised. Not stored.
  fitsIn?: number
}

/** The odds say nothing is likely and short enough for the time asked, and nothing in reach can be
 * moved forward either: no plan is made, and `fitsIn` is the shortest session that would have one
 * (null when none would). When something in reach can be moved forward, a progress plan comes
 * instead, with every step `partial`. */
export class NothingFits extends Error {
  constructor(public readonly fitsIn: number | null) {
    super('nothing fits in this session')
  }
}

// A plan belongs to one sitting: it stays active for the time asked plus a grace period from when the
// player plays (a trophy of that game lands), waiting for that sitting up to a day; then it remains
// visible as a recap until the next day. Trophies that land after its time still tick it off for a
// while (PSN reports them late, and a player may finish a step right after).
const GRACE_MINUTES = 60
const WAIT_HOURS = 24
const LATE_HOURS = 48
const RECAP_HOURS = 20
const DEMO_PLAN_AGE = 25 * 60_000

// Builds a route for one play session: which trophies fit in the time available,
// in which order, with the trick for each. Base-game trophies come first; the
// platinum itself is never a step.
export async function planSession(
  user: User,
  ctx: GameContext,
  minutes: number,
): Promise<PlanView> {
  // Asked again while a route of this game is on: the player wants another way, so the model is told
  // which trophies to change.
  // The demo asks the model nothing, and reads no plan before being refused.
  const current = isDemo(user) ? undefined : await activePlan(user.id)
  // A progress step asked again with more time is not a route to change: the longer session is
  // where that trophy can finally pop ("Build a 2-hour route" after a progress session).
  const avoid =
    current?.status === 'active' && current.game === ctx.game.id
      ? current.steps.filter((s) => !(s.partial && minutes > current.minutes)).map((s) => s.trophy)
      : []
  // How the routes of this game went so far, for the model to leave out what nobody gets done. A
  // failed read only costs the plan that knowledge.
  const np = ctx.title.npCommunicationId
  const history =
    isDemo(user) || !np ? undefined : await planHistory(user.id, np).catch(() => undefined)
  // The journey's route and the trophies' real times: the plan sizes the journey to the time asked
  // instead of choosing on its own.
  const facts = isDemo(user) ? undefined : await planFacts(ctx).catch(() => undefined)
  // Everything up to the saved plan runs inside the model work: the plugins' hooks charge for it
  // before, and give it back (modelFailed) when no plan reaches the player, whether the model
  // failed, nothing fits the time, the answer had no steps or the plan could not be saved.
  return aroundModel({ user, action: 'plan', game: ctx.game.id }, async () => {
    const plan = await tagged({ user: user.id, buddyName: user.buddy_name, action: 'plan' }, () =>
      ai<
        Omit<SessionPlan, 'game' | 'gameName' | 'minutes' | 'createdAt'> & {
          fitsIn?: number | null
        }
      >('/plans/session', {
        context: aiContext(ctx, user),
        minutes,
        avoid,
        ...(history?.outcomes.length ? { history } : {}),
        ...(facts ? { journey: facts } : {}),
      }),
    )
    if (!plan.steps.length && plan.fitsIn !== undefined) throw new NothingFits(plan.fitsIn)
    const { fitsIn, ...written } = plan
    const steps = shapeCore(
      foldProgress(oneStepPerTrophy(listNames(plan.steps, ctx.trophies)), ctx.trophies),
      minutes,
    )
    // A plan with nothing to do is a failed answer, not a plan: the one on screen stays.
    if (!steps.length) throw new Error('session plan came back with no steps')
    const saved = await startPlan(
      user,
      {
        ...written,
        steps,
        game: ctx.game.id,
        gameName: ctx.game.name,
        minutes,
        createdAt: new Date().toISOString(),
      },
      ctx,
    )
    // A progress plan (no trophy could be promised in the time asked) still says how long a
    // session would need to promise one, for the page to offer it. It is not stored.
    return { ...view(saved, ctx), ...(typeof fitsIn === 'number' ? { fitsIn } : {}) }
  })
}

// A new plan, Nexo's or a connected assistant's, takes the place of the one on screen; that one
// keeps the steps done by now. Each step remembers its trophy's id, to be checked without PSN.
/** One step per trophy: a trophy split across several steps (its collectibles one stretch at a time)
 * never ticks off until the last one, so the steps of the same trophy become one, where it first
 * came, with their minutes added and their texts joined. */
export function oneStepPerTrophy(steps: PlanStep[]): PlanStep[] {
  const byTrophy = new Map<string, PlanStep>()
  for (const s of steps) {
    const seen = byTrophy.get(s.trophy)
    if (!seen) {
      byTrophy.set(s.trophy, { ...s })
      continue
    }
    seen.minutes += s.minutes
    seen.how = [seen.how, s.how].filter(Boolean).join(' ')
    seen.trick = [...new Set([seen.trick, s.trick].filter(Boolean))].join(' ') || null
    seen.flexible = seen.flexible && s.flexible
    // Part of what the session is for when any of its parts is.
    if (seen.core === false && s.core !== false) delete seen.core
    // The merged step pops when any of its parts did.
    if (seen.earns === false && s.earns !== false) delete seen.earns
  }
  return [...byTrophy.values()]
}

/** What the session is for comes first, the extras after it, each group in the order it had. */
export const coreFirst = (steps: PlanStep[]): PlanStep[] => [
  ...steps.filter((s) => s.core !== false),
  ...steps.filter((s) => s.core === false),
]

/** The steps under the names the trophy list gives. The model sometimes copies the list's line,
 * "Um médico! (Medic!)", and a step under that name would never tick off. */
export function listNames(steps: PlanStep[], trophies: TrophyStatus[]): PlanStep[] {
  const names = new Set(trophies.map((t) => t.name))
  const lined = new Map(trophies.map((t) => [`${t.name} (${t.nameEn})`, t.name]))
  return steps.map((s) =>
    names.has(s.trophy) ? s : { ...s, trophy: lined.get(s.trophy) ?? s.trophy },
  )
}

// What a session can promise: a few steps, in well under the time asked. The model is told so, and
// does not always listen, so the plan is held to it here.
const CORE_STEPS = 3
const CORE_SHARE = 0.6
const SHORT_SESSION = 30

/** Keeps as the core the first steps that fit what a session can promise (one step in a short
 * session, three at most, within 60% of the time); what the model marked beyond that becomes an
 * extra. The first step always counts, since a session needs a goal; when it alone is longer than
 * the session, it is marked `partial`: the goal is to move it forward, not to see it pop. */
export function shapeCore(steps: PlanStep[], minutes: number): PlanStep[] {
  const most = minutes <= SHORT_SESSION ? 1 : CORE_STEPS
  let kept = 0
  let used = 0
  let closed = false
  return coreFirst(steps).map((s) => {
    if (s.core === false) return s
    closed ||= kept > 0 && (kept >= most || used + s.minutes > minutes * CORE_SHARE)
    if (closed) return { ...s, core: false }
    kept++
    used += s.minutes
    return s.minutes > minutes ? { ...s, partial: true } : s
  })
}

/** A session lists only trophies that pop in it. A step that only moves a collectible trophy forward
 * goes inside the next step whose trophy pops (the one before, at the end), said as progress toward
 * that trophy, so the player never expects it to pop. With no trophy popping, the steps stay. */
export function foldProgress(steps: PlanStep[], trophies: TrophyStatus[]): PlanStep[] {
  const pops = (s: PlanStep) => s.earns !== false
  if (!steps.some(pops) || steps.every(pops)) return steps
  const detail = new Map(trophies.map((t) => [t.name, t.detail]))
  const out = steps.filter(pops).map((s) => ({ ...s }))
  steps.forEach((s, i) => {
    if (pops(s)) return
    const after = steps.slice(i + 1).find(pops)
    const host = out.find((o) => o.trophy === (after ?? steps.slice(0, i).findLast(pops))?.trophy)
    if (!host) return
    const about = detail.get(s.trophy)
    const note = `Para o troféu **${s.trophy}**${about ? ` (${about})` : ''}, que não sai nesta sessão: ${s.how}`
    host.how = [host.how, note].filter(Boolean).join('\n\n')
    host.minutes += s.minutes
  })
  return out
}

export async function startPlan(
  user: User,
  plan: SessionPlan,
  ctx: GameContext,
): Promise<SessionPlan> {
  const current = await activePlan(user.id)
  if (current?.status === 'active' && current.id)
    await closePlan(current.id, 'replaced', await ticked(user, current, ctx))
  const byName = new Map(ctx.trophies.map((t) => [t.name, t.id]))
  return savePlan(user.id, {
    ...plan,
    npCommunicationId: ctx.title.npCommunicationId,
    steps: coreFirst(foldProgress(oneStepPerTrophy(plan.steps), ctx.trophies)).map((s) => ({
      ...s,
      trophyId: byName.get(s.trophy) ?? null,
      done: false,
    })),
  })
}

/** Whether the player earned a trophy of the plan's game after the plan was made. */
export const started = (plan: SessionPlan, lastPlayed?: string | Date | null) =>
  !!lastPlayed && new Date(lastPlayed).getTime() > new Date(plan.createdAt).getTime()

/** When a plan's time runs out. `lastPlayed` is when the player last earned a trophy of its game:
 * before the plan (or unknown), the plan waits for the sitting up to a day; after it, the time asked
 * counts from that play. */
export function endsAt(plan: SessionPlan, lastPlayed?: string | Date | null): Date {
  const created = new Date(plan.createdAt).getTime()
  const span = (plan.minutes + GRACE_MINUTES) * 60_000
  if (!lastPlayed || !started(plan, lastPlayed))
    return new Date(Math.max(created + span, created + WAIT_HOURS * 3_600_000))
  return new Date(Math.max(created + span, new Date(lastPlayed).getTime() + GRACE_MINUTES * 60_000))
}

/** When the player last earned a trophy of the plan's game, from the last sync. */
async function lastPlayedOn(user: string, plan: SessionPlan): Promise<string | null> {
  if (!plan.npCommunicationId) return null
  return (await getTitle(user, plan.npCommunicationId))?.last_updated_at ?? null
}

// The steps with whether each was earned: from the trophies just read when they are this game's,
// otherwise from the earned trophies the last sync stored.
async function ticked(user: User, plan: SessionPlan, ctx?: GameContext): Promise<PlanStep[]> {
  const strip = ({
    trophy,
    trophyId,
    minutes,
    how,
    why,
    trick,
    flexible,
    core,
    partial,
    chance,
  }: PlanStep) => ({
    trophy,
    trophyId: trophyId ?? null,
    minutes,
    how,
    why,
    trick,
    flexible,
    ...(core === false ? { core } : {}),
    ...(partial ? { partial } : {}),
    ...(chance !== undefined ? { chance } : {}),
  })
  if (ctx?.game.id === plan.game)
    return view(plan, ctx).steps.map((s) => ({ ...strip(s), done: s.done }))
  return doneFromLibrary(user.id, plan).then((steps) =>
    steps.map((s) => ({ ...strip(s), done: s.done })),
  )
}

async function doneFromLibrary(user: string, plan: SessionPlan): Promise<PlanStep[]> {
  const title = plan.npCommunicationId ? await getTitle(user, plan.npCommunicationId) : undefined
  const earned = new Set(title?.earned_ids ?? [])
  return plan.steps.map((s) => ({ ...s, done: s.trophyId != null && earned.has(s.trophyId) }))
}

// Plans whose time ran out with no action, closed by the hourly check: their end is when the time
// ran out, and the steps are checked against the trophies the last sync stored.
export async function expirePlans(now = Date.now()): Promise<number> {
  let n = 0
  for (const plan of await activePlans()) {
    const end = endsAt(plan, await lastPlayedOn(String(plan.user), plan))
    if (now < end.getTime() || !plan.id) continue
    await closePlan(plan.id, 'expired', await doneFromLibrary(String(plan.user), plan), end)
    n++
  }
  await tickLate(now)
  return n
}

// Plans expired in the last two days: a step whose trophy landed after the plan's time is done too.
async function tickLate(now: number): Promise<void> {
  for (const plan of await expiredSince(new Date(now - LATE_HOURS * 3_600_000))) {
    if (!plan.id) continue
    const steps = await doneFromLibrary(String(plan.user), plan)
    if (steps.some((s, i) => s.done && !plan.steps[i]?.done)) await setPlanSteps(plan.id, steps)
  }
}

// Steps tick themselves off as PSN reports the trophies earned.
function view(plan: SessionPlan, ctx?: GameContext): PlanView {
  const earned = new Set(
    (ctx?.game.id === plan.game ? ctx.trophies : []).filter((t) => t.earned).map((t) => t.name),
  )
  const byName = new Map((ctx?.game.id === plan.game ? ctx.trophies : []).map((t) => [t.name, t]))
  let clock = 0
  const steps = plan.steps.map((s) => {
    const trophy = byName.get(s.trophy)
    const step = {
      ...s,
      flexible: s.flexible ?? false,
      core: s.core !== false,
      done: earned.has(s.trophy),
      startsAt: clock,
      iconUrl: trophy?.iconUrl ?? null,
      detail: trophy?.detail ?? null,
      nameEn: trophy?.nameEn || null,
      detailEn: trophy?.detailEn || null,
      type: trophy?.type ?? null,
    }
    clock += s.minutes
    return step
  })
  const doneCount = steps.filter((s) => s.done).length
  const core = steps.filter((s) => s.core !== false)
  const coreDone = core.filter((s) => s.done).length
  const lastPlayed = ctx?.game.id === plan.game ? ctx.title.lastUpdated : null
  const expiresAt = endsAt(plan, lastPlayed).toISOString()
  // Done by what the session is for: an extra left undone does not keep the route open.
  const status: PlanStatus =
    core.length > 0 && coreDone === core.length
      ? 'done'
      : Date.now() > new Date(expiresAt).getTime()
        ? 'expired'
        : 'active'
  return {
    ...plan,
    steps,
    doneCount,
    coreCount: core.length,
    coreDone,
    status,
    nextIndex: status === 'active' ? steps.findIndex((s) => !s.done) : -1,
    expiresAt,
    started: started(plan, lastPlayed),
  }
}

export async function currentPlan(user: User, ctx?: GameContext): Promise<PlanView | null> {
  const stored = (await activePlan(user.id)) ?? null
  if (!stored || (ctx && stored.game !== ctx.game.id)) return null
  // The demo's stored plan is always the one being played: it never expires.
  const plan = isDemo(user)
    ? { ...stored, createdAt: new Date(Date.now() - DEMO_PLAN_AGE).toISOString() }
    : stored
  const lastPlayed = ctx?.game.id === plan.game ? ctx.title.lastUpdated : null
  if (Date.now() > endsAt(plan, lastPlayed).getTime() + RECAP_HOURS * 3_600_000) return null
  // The demo's plan is the session being played.
  return isDemo(user) ? { ...view(plan, ctx), started: true } : view(plan, ctx)
}

// The player takes the plan off the screen: ending the session while it runs, or dismissing it once
// it is over. A plan closed with no step done may get a reason, asked for afterwards.
export async function discardPlan(
  user: User,
  ctx?: GameContext,
): Promise<{ id: string; askReason: boolean } | null> {
  const current = await activePlan(user.id)
  if (!current?.id || (ctx && current.game !== ctx.game.id)) return null
  const steps = await ticked(user, current, ctx)
  const end = endsAt(
    current,
    ctx?.game.id === current.game ? ctx.title.lastUpdated : await lastPlayedOn(user.id, current),
  )
  const over = Date.now() > end.getTime()
  const core = steps.filter((s) => s.core !== false)
  const done = core.length > 0 && core.every((s) => s.done)
  await closePlan(current.id, over || done ? 'dismissed' : 'ended', steps, over ? end : new Date())
  return { id: current.id, askReason: !steps.some((s) => s.done) }
}

// Labels in the player's language; the steps are the plan as the model wrote it.
export function planReport(p: PlanView, locale: Locale = DEFAULT_LOCALE): string {
  const t = translator(messages, locale)
  const h = (m: number) =>
    m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m}min`
  return [
    t('title', { duration: h(p.minutes), game: p.gameName }),
    p.summary,
    '',
    ...p.steps.map(
      (s, i) =>
        `${i + 1}. ${s.done ? '✅ ' : ''}**${locale === Language.En && s.nameEn ? s.nameEn : s.trophy}** (~${h(s.minutes)})\n   ${s.how}${s.trick ? `\n   ${t('trick', { trick: s.trick })}` : ''}`,
    ),
    ...(p.warnings.length ? ['', ...p.warnings.map((w) => `⚠️ ${w}`)] : []),
    ...(p.ifTimeLeft ? ['', t('ifTimeLeft', { text: p.ifTimeLeft })] : []),
  ].join('\n')
}
