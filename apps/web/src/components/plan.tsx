/** Session planner: pick the time you have, get the ordered route of trophies. */
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useApp } from '../app/app-state'
import { defineMessages, Language, type Translator, translator, useMessages } from '../i18n/i18n'
import { ApiError, api, del } from '../lib/api'
import { fmtClock, fmtDate, fmtMinutes } from '../lib/format'
import { plainText } from '../lib/text'
import { trophyDetail, trophyName } from '../lib/trophy-text'
import type { AssistantKey, Trophy } from '../lib/types'
import { modelWorkDone } from '../plugins'
import { Icon } from '../ui/icon'
import { GuideText, Markdown } from '../ui/markdown'
import { repeat, Sk } from '../ui/skeleton'
import { ErrorState } from '../ui/states'
import { toast } from '../ui/toast'
import { TrophyMedal } from '../ui/trophy-medal'
import { assistantName } from './app-logo'
import { DemoNote } from './demo'
import { PlanBuilding, type ScanTrophy } from './plan-building'
import './plan.css'

const messages = defineMessages({
  [Language.PtBR]: {
    optionMinutes: '{count} min',
    optionHours: {
      one: '{count} hora',
      other: '{count} horas',
    },
    question: 'Quanto tempo você tem agora?',
    timeAvailable: 'Tempo disponível',
    build: 'Montar roteiro',
    cancel: 'Cancelar',
    step: {
      done: 'Feito',
      now: 'Agora',
      anytime: 'Qualquer momento',
      after: 'Depois do passo {step}',
      short: 'Passo {step}',
      free: 'Livre',
      bonus: 'Bônus',
      trick: 'Macete',
    },
    sectionLabel: 'Roteiro da sessão',
    eyebrow: 'ROTEIRO DA SESSÃO',
    eyebrowGame: 'ROTEIRO DA SESSÃO · {game}',
    by: 'feito no {name}',
    byOther: 'feito num assistente',
    nothingFits: 'Em {time}, nada sai com segurança de onde você está.',
    nothingFitsLead: 'Os troféus ao seu alcance agora pedem mais tempo que isso.',
    nothingFitsTry: 'Montar de {time}',
    nothingFitsNever:
      'Nenhum troféu ao seu alcance sai com segurança numa sessão só. Avance na história e tente de novo.',
    inviteTitle: 'Vai jogar agora? Eu monto o caminho.',
    inviteLead:
      'Você diz quanto tempo tem; o Nexo escolhe os troféus que cabem e a ordem para pegá-los.',
    goal: {
      one: 'Meta desta sessão: {count} troféu',
      other: 'Meta desta sessão: {count} troféus',
    },
    bonusMore: '+{count} de bônus, se sobrar tempo',
    bonusNote: 'Bônus: só se sobrar tempo. Não conta para cumprir o roteiro.',
    partialNote: 'Este troféu pede mais do que esta sessão. A meta de hoje é avançar nele.',
    goalPartial: 'Meta desta sessão: avançar neste troféu',
    headingProgress: 'Sessão de progresso',
    headingProgressOver: 'Sessão de progresso encerrada.',
    progressLonger: 'Para um troféu sair com segurança daqui, a sessão precisa de {time}.',
    headingDone: 'Roteiro cumprido.',
    headingExpired: 'Sessão encerrada: {done} de {total} troféus.',
    headingActive: 'Siga na ordem · {done} de {total}',
    validUntil: '{time} · vale até {when}',
    waiting: '{time} · espera sua sessão até {when}',
    tomorrowAt: 'amanhã, {clock}',
    progressLabel: 'Progresso do roteiro',
    timeOf: '~{used} de {time}',
    warnings: {
      one: '{count} aviso para esta sessão',
      other: '{count} avisos para esta sessão',
    },
    endTitle: 'Fim da sessão',
    timeLeft: 'Sobrou tempo?',
    newRoute: 'Montar novo roteiro',
    redo: 'Refazer roteiro',
    dismiss: 'Dispensar',
    endSession: 'Encerrar sessão',
    ready: 'Roteiro de {time} pronto',
    failed: 'Não conseguimos montar o roteiro. Tenta de novo.',
    loadFailed: 'Não conseguimos carregar seu roteiro. Atualize para tentar novamente.',
    closeFailed: 'Não conseguimos encerrar o roteiro. Tente novamente.',
    reasonAsk: 'O roteiro não rolou? Se quiser, conta o porquê.',
    reasonSkip: 'Agora não',
    reasonThanks: 'Valeu, isso ajuda a melhorar os roteiros.',
    reason: {
      not_useful: 'Não ajudou',
      too_long: 'Longo demais',
      other_game: 'Mudei de jogo',
      no_time: 'Não deu pra jogar',
    },
  },
  [Language.En]: {
    optionMinutes: '{count} min',
    optionHours: {
      one: '{count} hour',
      other: '{count} hours',
    },
    question: 'How much time do you have now?',
    timeAvailable: 'Time available',
    build: 'Build route',
    cancel: 'Cancel',
    step: {
      done: 'Done',
      now: 'Now',
      anytime: 'Any time',
      after: 'After step {step}',
      short: 'Step {step}',
      free: 'Any time',
      bonus: 'Bonus',
      trick: 'Trick',
    },
    sectionLabel: 'Session route',
    eyebrow: 'SESSION ROUTE',
    eyebrowGame: 'SESSION ROUTE · {game}',
    by: 'made in {name}',
    byOther: 'made in an assistant',
    nothingFits: 'In {time}, nothing pops for sure from where you are.',
    nothingFitsLead: 'The trophies within your reach now need more time than that.',
    nothingFitsTry: 'Build a {time} route',
    nothingFitsNever:
      'No trophy within your reach pops for sure in one session. Move on in the story and try again.',
    inviteTitle: 'Playing now? I’ll map the way.',
    inviteLead:
      'Tell me how much time you have; Nexo picks the trophies that fit and the order to get them.',
    goal: {
      one: "This session's goal: {count} trophy",
      other: "This session's goal: {count} trophies",
    },
    bonusMore: '+{count} as a bonus, if time is left',
    bonusNote: 'Bonus: only if time is left. It does not count toward the route.',
    partialNote: "This trophy takes more than this session. Today's goal is to move it forward.",
    goalPartial: "This session's goal: move this trophy forward",
    headingProgress: 'Progress session',
    headingProgressOver: 'Progress session over.',
    progressLonger: 'For a trophy to pop for sure from here, a session needs {time}.',
    headingDone: 'Route complete.',
    headingExpired: 'Session over: {done} of {total} trophies.',
    headingActive: 'Follow the order · {done} of {total}',
    validUntil: '{time} · valid until {when}',
    waiting: '{time} · waits for your session until {when}',
    tomorrowAt: 'tomorrow, {clock}',
    progressLabel: 'Route progress',
    timeOf: '~{used} of {time}',
    warnings: {
      one: '{count} warning for this session',
      other: '{count} warnings for this session',
    },
    endTitle: 'End of session',
    timeLeft: 'Time left?',
    newRoute: 'Build a new route',
    redo: 'Redo route',
    dismiss: 'Dismiss',
    endSession: 'End session',
    ready: '{time} route ready',
    failed: 'We couldn’t build the route. Try again.',
    loadFailed: 'Could not load your route. Refresh to try again.',
    closeFailed: 'Could not end the route. Try again.',
    reasonAsk: 'Route didn’t work out? Tell me why, if you like.',
    reasonSkip: 'Not now',
    reasonThanks: 'Thanks, that helps make better routes.',
    reason: {
      not_useful: 'Didn’t help',
      too_long: 'Too long',
      other_game: 'Switched games',
      no_time: 'Didn’t get to play',
    },
  },
})
const tr = translator(messages)

// Why a route closed with no step done, asked once afterwards and never required.
const PLAN_REASONS = ['not_useful', 'too_long', 'other_game', 'no_time'] as const
export type PlanReason = (typeof PLAN_REASONS)[number]

// A roadmap for one sitting: trophies that fit in the time available, in the
// order to play them. It lives above the trophy list while the session lasts.
interface PlanStep {
  trophy: string
  minutes: number
  how: string
  why: string
  trick: string | null
  // Can be done at any point of the session (a grind, a purchase).
  flexible: boolean
  // false for an extra, done only if time is left; absent on older plans, where every step counts.
  core?: boolean
  // Longer than the session itself: the goal is to move it forward, not to see it pop.
  partial?: boolean
  done: boolean
  startsAt: number
  iconUrl: string | null
  type: string | null
  // The trophy's own description ("Open every secret chest"); absent on old plans.
  detail?: string | null
  // Its English name and description, for a player reading English.
  nameEn?: string | null
  detailEn?: string | null
}

export interface SessionPlan {
  game: string
  gameName: string
  minutes: number
  createdAt: string
  summary: string
  steps: PlanStep[]
  totalMinutes: number
  warnings: string[]
  ifTimeLeft: string | null
  /** A plan a connected assistant made in its chat: which one. */
  assistant?: AssistantKey | null
  doneCount: number
  // The steps the session is for and how many are done: the route is done by these.
  coreCount?: number
  coreDone?: number
  status: 'active' | 'done' | 'expired'
  // The step to play now, or -1 when nothing is left.
  nextIndex: number
  expiresAt: string
  // false while the player has not played since the plan was made: it waits for the sitting.
  started?: boolean
  // On a progress session just built: the shortest session in which a trophy can be promised.
  fitsIn?: number
}

const PLAN_OPTIONS = [30, 60, 120, 180, 300]

// The last time picked, kept for the rest of the visit.
let lastMinutes = 120

function PlanPicker({
  minutes,
  onMinutes,
  onGo,
  onCancel,
  readOnly = false,
}: {
  minutes: number
  onMinutes: (m: number) => void
  onGo: () => void
  onCancel?: () => void
  readOnly?: boolean
}) {
  const t = useMessages(messages)
  return (
    <div className="plan-picker">
      <span className="plan-question">{t('question')}</span>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would restyle the chip row; the group role names it */}
      <div className="plan-options" role="group" aria-label={t('timeAvailable')}>
        {PLAN_OPTIONS.map((m) => (
          <button
            key={m}
            type="button"
            className={`chip ${m === minutes ? 'active' : ''}`}
            aria-pressed={m === minutes}
            aria-label={
              m < 60 ? t('optionMinutes', { count: m }) : t('optionHours', { count: m / 60 })
            }
            onClick={() => onMinutes(m)}
          >
            {/* The short form ("1h") on a phone, where five options share one line. */}
            <span className="when-wide" aria-hidden="true">
              {m < 60 ? t('optionMinutes', { count: m }) : t('optionHours', { count: m / 60 })}
            </span>
            <span className="when-narrow" aria-hidden="true">
              {m < 60 ? t('optionMinutes', { count: m }) : `${m / 60}h`}
            </span>
          </button>
        ))}
      </div>
      <button type="button" id="plan-go" disabled={readOnly} onClick={onGo}>
        <Icon name="compass" /> {t('build')}
      </button>
      {onCancel && (
        <button type="button" className="ghost" id="plan-cancel" onClick={onCancel}>
          {t('cancel')}
        </button>
      )}
    </div>
  )
}

/** The tag over a step: done, the one to play now, any time, or after the step before it. */
function stepLabel(t: Translator<typeof messages>, s: PlanStep, i: number, state: string) {
  if (s.done) return t('step.done')
  if (state === 'next') return t('step.now')
  if (s.core === false) return t('step.bonus')
  if (s.flexible) return t('step.anytime')
  return t('step.after', { step: i })
}

/** The route as a track of its trophies (lit up to the step to play now) and, under it, the picked
 * step open: what to do, the trick and the time. The session's end waits at the end of the track. */
function Route({ plan }: { plan: SessionPlan }) {
  const t = useMessages(messages)
  const steps = plan.steps
  const [picked, setPicked] = useState<number | null>(null)
  const next =
    plan.nextIndex >= 0 && plan.nextIndex < steps.length && !steps[plan.nextIndex].done
      ? plan.nextIndex
      : steps.findIndex((s) => !s.done)
  const open = picked ?? (next >= 0 ? next : steps.length)
  const stops = steps.length + 1
  const lit = (next >= 0 ? next : steps.length) / (stops - 1)
  const s = steps[open] as PlanStep | undefined
  const state = (i: number) => (steps[i].done ? 'done' : i === next ? 'next' : 'later')
  // On the track a short tag: the step's number, unless it is done, now or free.
  const tag = (step: PlanStep, i: number) =>
    step.done
      ? t('step.done')
      : i === next
        ? t('step.now')
        : step.core === false
          ? t('step.bonus')
          : step.flexible
            ? t('step.free')
            : t('step.short', { step: i + 1 })
  // The stop open below stays in view on a track that scrolls sideways.
  const track = useRef<HTMLDivElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `open` is the trigger: the stop it presses
  useEffect(() => {
    const box = track.current
    const stop = box?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!box || !stop) return
    // Measured on screen: the button's offsetLeft is from its own stop, not from the track.
    const left =
      box.scrollLeft +
      stop.getBoundingClientRect().left -
      box.getBoundingClientRect().left -
      (box.clientWidth - stop.offsetWidth) / 2
    box.scrollTo({ left: Math.max(0, left), behavior: picked === null ? 'auto' : 'smooth' })
  }, [open, picked])
  return (
    <>
      <div className="route-scroll" ref={track}>
        <ol className="route-track" style={{ '--stops': stops, '--lit': lit } as CSSProperties}>
          {steps.map((step, i) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: the route's order is fixed; a trophy can repeat
              key={`${step.trophy}-${i}`}
              className={`route-stop ${state(i)}${step.flexible ? ' flexible' : ''}${step.core === false ? ' bonus' : ''}`}
              style={{ '--i': i } as CSSProperties}
            >
              <button
                type="button"
                aria-pressed={i === open}
                data-step={i}
                onClick={() => setPicked(i)}
              >
                <span className={`route-art ${step.type ?? ''}`}>
                  {step.iconUrl ? (
                    <img src={step.iconUrl} alt="" loading="lazy" />
                  ) : (
                    <TrophyMedal type={step.type ?? 'bronze'} />
                  )}
                  {step.done && (
                    <span className="route-check">
                      <Icon name="check" />
                    </span>
                  )}
                </span>
                <span className="route-tag">{tag(step, i)}</span>
                <span className="route-clock">{fmtMinutes(step.startsAt)}</span>
              </button>
            </li>
          ))}
          <li className="route-stop end" style={{ '--i': steps.length } as CSSProperties}>
            <button
              type="button"
              aria-pressed={open === steps.length}
              onClick={() => setPicked(steps.length)}
            >
              <span className="route-art">
                <TrophyMedal type="gold" />
              </span>
              <span className="route-tag">{t('endTitle')}</span>
              <span className="route-clock">{fmtMinutes(plan.totalMinutes)}</span>
            </button>
          </li>
        </ol>
      </div>
      {s ? (
        <article key={open} className={`route-focus ${state(open)} tier-${s.type ?? 'bronze'}`}>
          <div className="route-focus-art">
            {s.iconUrl ? <img src={s.iconUrl} alt="" /> : <TrophyMedal type={s.type ?? 'bronze'} />}
          </div>
          <div className="route-focus-body">
            <header>
              <span className="road-tag">{stepLabel(t, s, open, state(open))}</span>
              <span className="road-time">
                <Icon name="clock" /> ~{fmtMinutes(s.minutes)}
              </span>
            </header>
            <h3>{trophyName({ name: s.trophy, nameEn: s.nameEn })}</h3>
            {trophyDetail(s) && <p className="route-detail">{trophyDetail(s)}</p>}
            {s.core === false && !s.done && <p className="route-bonus-note">{t('bonusNote')}</p>}
            {s.partial && !s.done && <p className="route-bonus-note">{t('partialNote')}</p>}
            <Markdown text={s.how} />
            {s.trick && (
              <div className="plan-trick">
                <Icon name="bookmark" />
                <span>
                  <b>{t('step.trick')}</b> <GuideText text={s.trick} />
                </span>
              </div>
            )}
          </div>
        </article>
      ) : (
        <article key="end" className="route-focus end">
          <div className="route-focus-art">
            <TrophyMedal type="platinum" />
          </div>
          <div className="route-focus-body">
            <h3>{t('endTitle')}</h3>
            {plan.ifTimeLeft && (
              <p>
                {t('timeLeft')} {plainText(plan.ifTimeLeft)}
              </p>
            )}
          </div>
        </article>
      )}
    </>
  )
}

/** Placeholder mission head: the band, the goal and an empty gauge, in the open plan's places. */
function MissionSkeleton() {
  return (
    <>
      <header className="mission-band">
        <Sk w="180px" h={10} />
        <Sk w="80px" h={10} />
      </header>
      <div className="mission-head">
        <div className="mission-goal">
          <Sk w="220px" h={26} />
          <Sk w="80%" h={12} style={{ marginTop: 10 }} />
        </div>
        <div className="mission-meter">
          <div className="mission-segs">
            {repeat(4, () => (
              <i />
            ))}
          </div>
          <Sk w="48px" h={18} />
        </div>
      </div>
    </>
  )
}

/** Placeholder route: four steps, used while the plan loads. */
function PlanSkeleton() {
  return (
    <>
      <div className="route-scroll">
        <ol className="route-track" style={{ '--stops': 5, '--lit': 0 } as CSSProperties}>
          {repeat(5, () => (
            <li className="route-stop later">
              <span className="route-stop-sk">
                <Sk w="56px" h={56} style={{ borderRadius: 12 }} />
                <Sk w="44px" h={9} />
                <Sk w="28px" h={8} />
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="route-focus route-focus-sk">
        <div className="route-focus-art">
          <Sk h={0} style={{ height: '100%' }} />
        </div>
        <div className="route-focus-body">
          <Sk w="72px" h={20} />
          <Sk w="60%" h={22} />
          <Sk h={12} />
          <Sk w="80%" h={12} />
        </div>
      </div>
    </>
  )
}

/** Redo or end the route; once it is over, start a new one or put it away. */
function PlanActions({
  closed,
  discarding,
  onNew,
  onDiscard,
}: {
  closed: boolean
  discarding?: boolean
  onNew: () => void
  onDiscard: () => void
}) {
  const t = useMessages(messages)
  return (
    <footer className="plan-actions">
      <button type="button" className="ghost sm" id="plan-new" onClick={onNew}>
        <Icon name="refresh" /> {closed ? t('newRoute') : t('redo')}
      </button>
      <button
        type="button"
        className="ghost sm"
        id="plan-discard"
        disabled={discarding}
        onClick={onDiscard}
      >
        <Icon name="close" /> {closed ? t('dismiss') : t('endSession')}
      </button>
    </footer>
  )
}

export interface PlanProps {
  /** undefined while the first GET is on its way. */
  plan: SessionPlan | null | undefined
  /** Nexo is building a new route. */
  busy?: boolean
  /** The player asked for a new route and is picking the time again. */
  picking?: boolean
  minutes: number
  discarding?: boolean
  onMinutes: (m: number) => void
  onGo: () => void
  onCancel: () => void
  onNew: () => void
  onDiscard: () => void
  sectionRef?: RefObject<HTMLElement | null>
  /** The demo: the stored route shows; building, redoing and ending one are not offered. */
  readOnly?: boolean
  /** The route just closed with no step done: ask why, optionally. */
  reasonAsk?: ReasonAskProps
  /** The game's open trophies, for the scanner while the route is built. */
  scan?: ScanTrophy[]
  /** The time asked had nothing that pops for sure: what was asked, and the time that would do. */
  nothingFits?: NothingFitsProps
  /** On a progress session just built: builds a route of the time in which a trophy pops. */
  onLonger?: (minutes: number) => void
}

interface NothingFitsProps {
  minutes: number
  fitsIn: number | null
  onTry: (minutes: number) => void
}

/** Above the picker: the time asked had nothing that pops for sure, and the time that would. */
function PlanNothingFits({ fits }: { fits?: NothingFitsProps }) {
  const t = useMessages(messages)
  if (!fits) return null
  const { minutes, fitsIn, onTry } = fits
  return (
    <div className="plan-nothing-fits" role="status">
      <Icon name="clock" />
      <div>
        <strong>{t('nothingFits', { time: fmtMinutes(minutes) })}</strong>
        <p className="muted">{fitsIn ? t('nothingFitsLead') : t('nothingFitsNever')}</p>
        {fitsIn ? (
          <button type="button" className="button ghost sm" onClick={() => onTry(fitsIn)}>
            {t('nothingFitsTry', { time: fmtMinutes(fitsIn) })}
          </button>
        ) : null}
      </div>
    </div>
  )
}

interface ReasonAskProps {
  onReason: (reason: PlanReason) => void
  onSkip: () => void
}

/** Above the invite, once: why the last route did not work out. Any answer, or none, closes it. */
function PlanReasonAsk({ ask }: { ask?: ReasonAskProps }) {
  const t = useMessages(messages)
  if (!ask) return null
  const { onReason, onSkip } = ask
  return (
    <fieldset className="plan-reason" aria-label={t('reasonAsk')}>
      <small className="muted">{t('reasonAsk')}</small>
      <div className="chips">
        {PLAN_REASONS.map((reason) => (
          <button key={reason} type="button" className="chip" onClick={() => onReason(reason)}>
            {t(`reason.${reason}`)}
          </button>
        ))}
        <button type="button" className="button ghost sm" onClick={onSkip}>
          {t('reasonSkip')}
        </button>
      </div>
    </fieldset>
  )
}

/** How full the bar is: by what the session is for, like the heading. */
function routeProgress(plan: SessionPlan) {
  const total = plan.coreCount ?? plan.steps.length
  if (!total) return 0
  return Math.min(100, Math.round(((plan.coreDone ?? plan.doneCount) / total) * 100))
}

/** One step's segment of the bar: done, the one to play now, and thinner when it is an extra. */
const segment = (step: PlanStep, now: boolean) =>
  `${step.done ? 'on' : now ? 'now' : ''}${step.core === false ? ' bonus' : ''}`

/** What the session promises, apart from what is only for spare time; nothing without extras. */
function PlanGoal({ plan }: { plan: SessionPlan }) {
  const t = useMessages(messages)
  const bonus = plan.steps.filter((s) => s.core === false).length
  // A goal longer than the session is said as progress: the trophy is not promised to pop.
  const partial = plan.steps.some((s) => s.partial && !s.done)
  if (!bonus && !partial) return null
  return (
    <p className="plan-goal">
      <b>
        {partial
          ? t('goalPartial')
          : t('goal', { count: plan.coreCount ?? plan.steps.length - bonus })}
      </b>{' '}
      {bonus > 0 && <span>{t('bonusMore', { count: bonus })}</span>}
    </p>
  )
}

/** A session that only moves trophies forward: no trophy could be promised in the time asked, so
 * every step it is for is longer than the session. */
function isProgress(plan: SessionPlan) {
  const core = plan.steps.filter((s) => s.core !== false)
  return core.length > 0 && core.every((s) => s.partial)
}

function planHeading(t: Translator<typeof messages>, plan: SessionPlan) {
  // Counted by what the session is for: the extras are for spare time.
  const total = plan.coreCount ?? plan.steps.length
  const done = plan.coreDone ?? plan.doneCount
  if (plan.status === 'done') return t('headingDone')
  if (plan.status === 'expired')
    return isProgress(plan) && !done
      ? t('headingProgressOver')
      : t('headingExpired', { done, total })
  if (isProgress(plan)) return t('headingProgress')
  return t('headingActive', { done, total })
}

/** On a progress session: how long a session needs for a trophy to pop, and a button to build it. */
function PlanLonger({ plan, onLonger }: { plan: SessionPlan; onLonger?: (m: number) => void }) {
  const t = useMessages(messages)
  const { fitsIn } = plan
  if (!onLonger || !fitsIn || plan.status !== 'active' || !isProgress(plan)) return null
  return (
    <p className="plan-longer">
      <span>{t('progressLonger', { time: fmtMinutes(fitsIn) })}</span>
      <button type="button" className="button ghost sm" onClick={() => onLonger(fitsIn)}>
        {t('nothingFitsTry', { time: fmtMinutes(fitsIn) })}
      </button>
    </p>
  )
}

/** Under the heading: until when an active route holds, or when a closed one was made; and the
 * assistant that made it, when one did. */
// The plan's end: the clock alone today, "tomorrow" on the next day, the date after that.
function until(t: Translator<typeof messages>, iso: string, now = new Date()) {
  const end = new Date(iso)
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (end.toDateString() === now.toDateString()) return fmtClock(iso)
  if (end.toDateString() === tomorrow.toDateString())
    return t('tomorrowAt', { clock: fmtClock(iso) })
  return `${fmtDate(iso)}, ${fmtClock(iso)}`
}

function planSub(t: Translator<typeof messages>, plan: SessionPlan) {
  const time = fmtMinutes(plan.minutes)
  const when =
    plan.status === 'active'
      ? t(plan.started === false ? 'waiting' : 'validUntil', {
          time,
          when: until(t, plan.expiresAt),
        })
      : `${time} · ${fmtDate(plan.createdAt)}, ${fmtClock(plan.createdAt)}`
  if (!plan.assistant) return when
  const name = assistantName(plan.assistant)
  return `${when} · ${name ? t('by', { name }) : t('byOther')}`
}

/** The session plan card, every state of it. The container is `PlanCard`. */
export function Plan({
  plan,
  busy,
  picking,
  minutes,
  discarding,
  onMinutes,
  onGo,
  onCancel,
  onNew,
  onDiscard,
  sectionRef,
  readOnly = false,
  reasonAsk,
  nothingFits,
  onLonger,
  scan,
}: PlanProps) {
  const t = useMessages(messages)
  const section = (className: string, children: ReactNode) => (
    <section className={className} id="plan-card" aria-label={t('sectionLabel')} ref={sectionRef}>
      {children}
    </section>
  )
  if (plan === undefined && !busy)
    return section(
      'plan plan-open plan-loading',
      <>
        <MissionSkeleton />
        <PlanSkeleton />
      </>,
    )
  if (busy) return section('plan plan-open', <PlanBuilding minutes={minutes} trophies={scan} />)
  if (!plan || picking)
    return section(
      'plan plan-empty',
      <>
        <PlanReasonAsk ask={reasonAsk} />
        <PlanNothingFits fits={nothingFits} />
        <div className="plan-invite">
          <span className="plan-badge">
            <Icon name="compass" />
          </span>
          <div className="plan-invite-text">
            <span className="eyebrow">{t('eyebrow')}</span>
            <h2>{t('inviteTitle')}</h2>
            <p>{t('inviteLead')}</p>
          </div>
        </div>
        <PlanPicker
          minutes={minutes}
          onMinutes={onMinutes}
          onGo={onGo}
          onCancel={picking && plan ? onCancel : undefined}
          readOnly={readOnly}
        />
        {readOnly && <DemoNote />}
      </>,
    )
  const progress = routeProgress(plan)
  const closed = plan.status !== 'active'
  const heading = planHeading(t, plan)
  const sub = planSub(t, plan)
  return section(
    `plan plan-open ${closed ? 'plan-closed' : ''}`,
    <>
      {/* A mission log: the band names the game and the time, the head the goal and the gauge. */}
      <header className="mission-band">
        <span className="mission-eyebrow">
          <Icon name="compass" /> {t('eyebrowGame', { game: plan.gameName })}
        </span>
        <span className="mission-clock">
          <Icon name="clock" /> {sub}
        </span>
      </header>
      <div className="mission-head">
        <div className="mission-goal">
          <h2>{heading}</h2>
          <p>{plainText(plan.summary)}</p>
          <PlanGoal plan={plan} />
          {!readOnly && <PlanLonger plan={plan} onLonger={onLonger} />}
        </div>
        <div className="mission-meter">
          <div
            className="mission-segs"
            role="progressbar"
            aria-label={t('progressLabel')}
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {plan.steps.map((step, i) => (
              <i
                // biome-ignore lint/suspicious/noArrayIndexKey: one segment per step, in order
                key={i}
                className={segment(step, i === plan.nextIndex)}
              />
            ))}
          </div>
          <span className="mission-count">
            <b>{progress}%</b>
            <span>
              <Icon name="clock" />{' '}
              {t('timeOf', {
                used: fmtMinutes(plan.totalMinutes),
                time: fmtMinutes(plan.minutes),
              })}
            </span>
          </span>
        </div>
      </div>
      {plan.warnings.length > 0 && (
        <details className="plan-warnings">
          <summary>
            <Icon name="warning" /> {t('warnings', { count: plan.warnings.length })}{' '}
            <Icon name="chevron-down" />
          </summary>
          <ul>
            {plan.warnings.map((w) => (
              <li key={w}>{plainText(w)}</li>
            ))}
          </ul>
        </details>
      )}
      <Route plan={plan} />
      {!readOnly && (
        <PlanActions closed={closed} discarding={discarding} onNew={onNew} onDiscard={onDiscard} />
      )}
    </>,
  )
}

// Trophies on the scanner while a route is built: the open ones with art first.
const SCAN = 12

/** The game's open trophies for the scanner, the ones with art first. */
function scanOf(trophies?: Trophy[]): ScanTrophy[] {
  const open = (trophies ?? []).filter((t) => !t.earned && t.type !== 'platinum')
  return [...open.filter((t) => t.iconUrl), ...open.filter((t) => !t.iconUrl)]
    .slice(0, SCAN)
    .map(({ iconUrl, type }) => ({ ...(iconUrl ? { iconUrl } : {}), type }))
}

/** When the server found nothing that pops for sure in the time asked: the time that would do
 * (null when none would). Undefined for any other failure. */
function nothingFitsIn(e: unknown): number | null | undefined {
  if (!(e instanceof ApiError) || e.code !== 'nothing_fits') return undefined
  return typeof e.data?.fitsIn === 'number' ? e.data.fitsIn : null
}

/** A progress session's longer route, kept for that plan (by when it was made). */
const longerOf = ({ createdAt, fitsIn }: SessionPlan) => (fitsIn ? { createdAt, fitsIn } : null)

/** Loads the session plan, refreshes it with the app state and builds or discards it. */
export function PlanCard({ np, trophies }: { np?: string; trophies?: Trophy[] } = {}) {
  const endpoint = `/api/plan${np ? `?np=${encodeURIComponent(np)}` : ''}`
  const [failed, setFailed] = useState(false)
  const { syncedAt, me } = useApp()
  const [plan, setPlan] = useState<SessionPlan | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [picking, setPicking] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  // The route just closed with no step done, to ask why: its id.
  const [closed, setClosed] = useState<string | null>(null)
  // The time asked last had nothing that pops for sure, and the time that would.
  const [tooShort, setTooShort] = useState<{ minutes: number; fitsIn: number | null } | null>(null)
  // A progress session just built comes with the time that would promise a trophy; the refreshes
  // do not carry it, so it is kept for that plan (by when it was made) while it is on screen.
  const [longer, setLonger] = useState<{ createdAt: string; fitsIn: number } | null>(null)
  const [minutes, setMinutes] = useState(lastMinutes)
  const sectionRef = useRef<HTMLElement>(null)
  // Background refreshes must not replace the picker or a plan being built.
  const hold = useRef(false)
  hold.current = busy || picking
  const synced = syncedAt?.getTime()

  // Steps get ticked as trophies pop, so the plan reloads with every state sync.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `synced` is the trigger, not an input
  useEffect(() => {
    if (hold.current) return
    let live = true
    setFailed(false)
    api<{ plan: SessionPlan | null }>(endpoint)
      .then((r) => live && !hold.current && setPlan(r.plan))
      .catch(() => live && !hold.current && setFailed(true))
    return () => {
      live = false
    }
  }, [synced, endpoint])

  const go = async (asked = minutes) => {
    setClosed(null)
    setTooShort(null)
    setBusy(true)
    setPicking(false)
    try {
      const r = await api<{ plan: SessionPlan }>('/api/plan', {
        minutes: asked,
        ...(np ? { np } : {}),
      })
      setPlan(r.plan)
      setLonger(longerOf(r.plan))
      setBusy(false)
      requestAnimationFrame(() =>
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      )
      toast(tr('ready', { time: fmtMinutes(asked) }), 'success')
      modelWorkDone()
    } catch (e) {
      setBusy(false)
      const short = nothingFitsIn(e)
      if (short !== undefined) {
        setTooShort({ minutes: asked, fitsIn: short })
        // Back to the picker, the plan on screen (if any) still there to return to.
        if (plan) setPicking(true)
        return
      }
      if (!(e instanceof ApiError && e.handled)) toast(tr('failed'))
    }
  }

  // The time the AI service said would promise a trophy: picked, and built right away.
  const goLonger = (m: number) => {
    lastMinutes = m
    setMinutes(m)
    go(m)
  }

  const discard = async () => {
    setDiscarding(true)
    const r = await del<{ closed: string | null; askReason: boolean }>(endpoint).catch(() => null)
    setDiscarding(false)
    if (!r) {
      toast(tr('closeFailed'))
      return
    }
    setPlan(null)
    setClosed(r?.askReason && r.closed ? r.closed : null)
  }

  const reason = (why: PlanReason) => {
    if (closed) api('/api/plan/reason', { id: closed, reason: why }).catch(() => {})
    setClosed(null)
    toast(tr('reasonThanks'), 'success')
  }

  if (failed) return <ErrorState>{tr('loadFailed')}</ErrorState>
  return (
    <Plan
      plan={
        plan && longer?.createdAt === plan.createdAt ? { ...plan, fitsIn: longer.fitsIn } : plan
      }
      busy={busy}
      picking={picking}
      minutes={minutes}
      discarding={discarding}
      sectionRef={sectionRef}
      onMinutes={(m) => {
        lastMinutes = m
        setMinutes(m)
      }}
      onGo={() => go()}
      onCancel={() => {
        setPicking(false)
        setTooShort(null)
      }}
      onNew={() => setPicking(true)}
      onDiscard={discard}
      readOnly={me.demo === true}
      scan={scanOf(trophies)}
      reasonAsk={closed ? { onReason: reason, onSkip: () => setClosed(null) } : undefined}
      nothingFits={tooShort ? { ...tooShort, onTry: goLonger } : undefined}
      onLonger={goLonger}
    />
  )
}
