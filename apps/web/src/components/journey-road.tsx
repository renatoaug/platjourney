/** The journey on a large screen: one road in the recommended order. What the player already
 * earned sits behind them, small; ahead, every trophy still to get, numbered in the order the
 * journey recommends, each with the point of the story where it opens and the chapters as bands
 * over the road; the platinum closes it. Choosing a stop (a click, the arrows, the keyboard) shows
 * its advice under the road, which also scrolls by dragging and from the minimap. */
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { defineMessages, Language, type Translator, useMessages } from '../i18n/i18n'
import { campaignStep } from '../lib/campaign-text'
import { type CampaignTrack, trophyKey } from '../lib/campaign-track'
import { fmtMinutes, number } from '../lib/format'
import {
  type RoadLayout,
  roadLayout,
  type RoadStop as Stop,
  THREE_STOPS,
} from '../lib/journey-road-layout'
import { trophyName } from '../lib/trophy-text'
import type { CurrentGame, Trophy } from '../lib/types'
import { useMedia } from '../lib/use-media'
import { useSessionPlan } from '../lib/use-session-plan'
import { Icon } from '../ui/icon'
import { GuideText } from '../ui/markdown'
import { TrophyArt } from '../ui/trophy-art'
import { TrophyMedal } from '../ui/trophy-medal'
import { BuddyAvatar } from './buddy-avatar'
import { image } from './game-showcase'
import type { SessionPlan } from './plan'
import { RoadmapFocus } from './trophy-roadmap'
import './journey-road.css'

const messages = defineMessages({
  [Language.PtBR]: {
    road: 'Jornada até a platina, na ordem recomendada',
    you: 'Você',
    next: 'Próximo',
    destination: 'Destino',
    goalDone: 'Platina conquistada',
    allEarned: {
      one: 'Jornada completa · {count} troféu',
      other: 'Jornada completa · {count} troféus',
    },
    platinum: 'Platina',
    previous: 'Troféu anterior',
    following: 'Próximo troféu',
    center: 'Voltar ao próximo troféu',
    count: '{at} de {total} na jornada',
    earnedCount: { one: '{count} conquistado', other: '{count} conquistados' },
    finale: 'Final',
    earned: 'Conquistado',
    order: 'Passo {n} da jornada',
    chapterShort: 'Cap. {n}',
    behind: 'Já conquistados',
    missable: 'Perdível',
    afterStory: 'depois da história',
    afterMission: 'abre depois da {step}',
    afterStep: 'abre depois do {step}',
    opensMission: 'abre na {step}',
    opensStep: 'abre no {step}',
    aroundMission: 'por volta da {step}',
    aroundStep: 'por volta do {step}',
    closes: 'Fim do cap. {n}',
    closesFinale: 'Fim da história',
    sessionBar: {
      one: 'Sessão de hoje · {count} troféu · {time}',
      other: 'Sessão de hoje · {count} troféus · {time}',
    },
    noReturnCount: { one: 'Ponto sem volta', other: '{count} pontos sem volta' },
    unlocked: 'Troféu desbloqueado',
    chapterProgress: '{earned}/{total}',
  },
  [Language.En]: {
    road: 'Journey to platinum, in the recommended order',
    you: 'You',
    next: 'Next',
    destination: 'Destination',
    goalDone: 'Platinum earned',
    allEarned: {
      one: 'Journey complete · {count} trophy',
      other: 'Journey complete · {count} trophies',
    },
    platinum: 'Platinum',
    previous: 'Previous trophy',
    following: 'Next trophy',
    center: 'Back to the next trophy',
    count: '{at} of {total} on the journey',
    earnedCount: { one: '{count} earned', other: '{count} earned' },
    finale: 'Finale',
    earned: 'Earned',
    order: 'Step {n} of the journey',
    chapterShort: 'Ch. {n}',
    behind: 'Already earned',
    missable: 'Missable',
    afterStory: 'after the story',
    afterMission: 'opens after {step}',
    afterStep: 'opens after {step}',
    opensMission: 'opens at {step}',
    opensStep: 'opens at {step}',
    aroundMission: 'around {step}',
    aroundStep: 'around {step}',
    closes: 'End of ch. {n}',
    closesFinale: 'End of the story',
    sessionBar: {
      one: "Today's session · {count} trophy · {time}",
      other: "Today's session · {count} trophies · {time}",
    },
    noReturnCount: { one: 'Point of no return', other: '{count} points of no return' },
    unlocked: 'Trophy unlocked',
    chapterProgress: '{earned}/{total}',
  },
})

/** Drag to scroll with a mouse; a drag never counts as a click on the stop under it. */
/** Draws the road smaller on a narrow screen so three stops always fit in view. */
function useThreeStops(scroller: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const box = scroller.current
    const track = box?.firstElementChild as HTMLElement | null
    if (!box || !track) return
    const fit = () => {
      track.style.zoom = String(Math.min(1, box.clientWidth / THREE_STOPS))
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(fit)
    watch.observe(box)
    return () => watch.disconnect()
  }, [scroller])
}

function useDragScroll() {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !ref.current) return
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || !ref.current) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true
      ref.current.setPointerCapture(e.pointerId)
      ref.current.classList.add('is-dragging')
    }
    if (d.moved) ref.current.scrollLeft = d.left - dx
  }
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.moved) ref.current?.releasePointerCapture(e.pointerId)
    ref.current?.classList.remove('is-dragging')
    // Keep the flag until the click that follows the drag has been swallowed.
    setTimeout(() => {
      drag.current = null
    })
  }
  const onClickCapture = (e: MouseEvent) => {
    if (drag.current?.moved) {
      e.preventDefault()
      e.stopPropagation()
    }
  }
  return {
    ref,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: end,
      onPointerCancel: end,
      onClickCapture,
    },
  }
}

const RARITY = ['ultra', 'very', 'rare', 'common'] as const

/** Over a stop: "next", or the banner of a chapter's last story trophy. */
function StopFlag({ next, closes }: { next: boolean; closes?: number }) {
  const t = useMessages(messages)
  if (next) return <span className="road-flag">{t('next')}</span>
  if (closes === undefined) return null
  return (
    <span className="road-flag is-boss">
      {closes ? t('closes', { n: number(closes) }) : t('closesFinale')}
    </span>
  )
}

/** Under a stop ahead: where it opens, whether it can be lost, its time in today's session. */
/** One meaning under every stop, when it falls: a story trophy's step; where players usually got
 * one; else, never read as "it falls here", where it opens. A stretch keeps its range. */
function whereLabel(
  t: Translator<typeof messages>,
  stop: Stop,
  unit: NonNullable<CampaignTrack['unit']>,
) {
  const mission = unit === 'mission'
  if (stop.around !== undefined)
    return t(mission ? 'aroundMission' : 'aroundStep', {
      step: campaignStep(unit, number(stop.around)),
    })
  const step = campaignStep(unit, number(stop.from ?? 0))
  const stretch = stop.to !== undefined && stop.to !== stop.from
  if (stop.story || stretch) return step
  if (stop.after) return t(mission ? 'afterMission' : 'afterStep', { step })
  return t(mission ? 'opensMission' : 'opensStep', { step })
}

function StopTags({
  stop,
  unit,
  total,
  session,
}: {
  stop: Stop
  unit?: CampaignTrack['unit']
  total?: number
  session?: { minutes: number; done: boolean }
}) {
  const t = useMessages(messages)
  return (
    <span className="road-tags">
      {stop.from !== undefined && unit && (
        <small className="road-where">
          {whereLabel(t, stop, unit)}
          {stop.to !== undefined &&
            stop.to !== stop.from &&
            ` → ${total !== undefined && stop.to > total ? t('afterStory') : number(stop.to)}`}
        </small>
      )}
      {stop.missable && (
        <small className="road-tag is-missable">
          <Icon name="warning" />
          {t('missable')}
        </small>
      )}
      {session && !session.done && (
        <small className="road-tag is-session">
          <Icon name="clock" />
          {fmtMinutes(session.minutes)}
        </small>
      )}
    </span>
  )
}

function RoadStop({
  stop,
  unit,
  total,
  next,
  chosen,
  session,
  fresh,
  onSelect,
}: {
  stop: Stop
  unit?: CampaignTrack['unit']
  total?: number
  next: boolean
  chosen: boolean
  /** Its step in the current session plan, when it is in one. */
  session?: { minutes: number; done: boolean }
  /** Just earned: it celebrates. */
  fresh: boolean
  onSelect: (trophy: Trophy) => void
}) {
  const t = useMessages(messages)
  const { trophy } = stop
  const rarity = trophy.rarityTier !== undefined ? RARITY[trophy.rarityTier] : undefined
  const classes = [
    'road-stop',
    `is-${trophy.type}`,
    stop.behind ? 'is-behind' : 'is-ahead',
    rarity && `rarity-${rarity}`,
    stop.missable && 'is-missable',
    stop.closes !== undefined && 'is-boss',
    session && 'in-session',
    fresh && 'is-fresh',
    next && 'is-next',
    chosen && 'is-selected',
  ]
  return (
    <button
      type="button"
      className={classes.filter(Boolean).join(' ')}
      style={{ left: stop.x }}
      aria-current={chosen ? 'step' : undefined}
      aria-label={trophyName(trophy)}
      tabIndex={chosen ? 0 : -1}
      onClick={() => onSelect(trophy)}
    >
      <StopFlag next={next} closes={stop.closes} />
      <span className="road-art">
        <TrophyArt key={trophy.iconUrl} url={trophy.iconUrl} tier={trophy.type} />
        {trophy.earned && (
          <span className="road-check" title={t('earned')}>
            <Icon name="check" />
          </span>
        )}
      </span>
      <span className="road-name">
        <span className="road-order" title={t('order', { n: stop.order })}>
          {stop.order}
        </span>
        {trophyName(trophy)}
      </span>
      {!stop.behind && <StopTags stop={stop} unit={unit} total={total} session={session} />}
    </button>
  )
}

/** Trophies earned since this road was last seen on this device: they celebrate once. */
function useFresh(np: string, earned: Trophy[]) {
  const [fresh, setFresh] = useState<Trophy[]>([])
  const keys = earned.map(trophyKey).join(',')
  // biome-ignore lint/correctness/useExhaustiveDependencies: `keys` stands for the earned list
  useEffect(() => {
    const store = `platjourney:road-earned:${np}`
    let seen: string[] | null = null
    try {
      seen = JSON.parse(localStorage.getItem(store) ?? 'null')
    } catch {}
    try {
      localStorage.setItem(store, JSON.stringify(earned.map(trophyKey)))
    } catch {}
    if (!seen) return
    const known = new Set(seen)
    const added = earned.filter((x) => !known.has(trophyKey(x)))
    if (!added.length) return
    setFresh(added)
    const timer = setTimeout(() => setFresh([]), 6000)
    return () => clearTimeout(timer)
  }, [np, keys])
  return fresh
}

/** The PS5-style banner for a trophy just earned. */
function Unlocked({ trophies }: { trophies: Trophy[] }) {
  const t = useMessages(messages)
  const last = trophies.at(-1)
  if (!last) return null
  return (
    <div className="road-unlocked" role="status">
      <span className="road-unlocked-art">
        <TrophyArt url={last.iconUrl} tier={last.type} eager />
      </span>
      <span>
        <small>{t('unlocked')}</small>
        <b>{trophyName(last)}</b>
      </span>
    </div>
  )
}

function RoadControls({
  at,
  total,
  earned,
  done,
  onStep,
  onCenter,
}: {
  at: number
  total: number
  earned: number
  /** The platinum is earned: the journey is over. */
  done: boolean
  onStep: (by: number) => void
  onCenter: () => void
}) {
  const t = useMessages(messages)
  const parts = done
    ? [t('allEarned', { count: total + 1 })]
    : [
        ...(at > 0 ? [t('count', { at: number(at), total: number(total) })] : []),
        ...(earned > 0 ? [t('earnedCount', { count: earned })] : []),
      ]
  return (
    <div className="road-controls">
      <span className="road-count">
        {parts.map((part) => (
          <span key={part}>{part}</span>
        ))}
      </span>
      <div>
        <button
          type="button"
          className="journey-icon-button"
          aria-label={t('previous')}
          onClick={() => onStep(-1)}
        >
          <Icon name="chevron-left" />
        </button>
        <button
          type="button"
          className="journey-icon-button"
          aria-label={t('center')}
          onClick={onCenter}
        >
          <Icon name="target" />
        </button>
        <button
          type="button"
          className="journey-icon-button"
          aria-label={t('following')}
          onClick={() => onStep(1)}
        >
          <Icon name="chevron-right" />
        </button>
      </div>
    </div>
  )
}

const chapterName = (
  t: ReturnType<typeof useMessages<typeof messages>>,
  track: CampaignTrack | undefined,
  index: number,
  short = false,
) => {
  const chapter = track?.chapters[index]
  if (!chapter?.number) return t('finale')
  return short
    ? t('chapterShort', { n: number(chapter.number) })
    : campaignStep('chapter', number(chapter.number))
}

function RoadBands({
  track,
  layout,
  shots,
}: {
  track?: CampaignTrack
  layout: RoadLayout
  shots: string[]
}) {
  const t = useMessages(messages)
  if (!track) return null
  return layout.bands.map((band) => {
    const chapter = track.chapters[band.chapter]
    const now = track.at !== undefined && chapter.from <= track.at && chapter.to >= track.at
    const shot = shots.length ? shots[(band.chapter + 1) % shots.length] : undefined
    return (
      <div
        key={`${band.chapter}-${band.left}`}
        className={`road-chapter${now ? ' is-now' : ''}`}
        style={{ left: band.left, width: band.right - band.left }}
      >
        {shot && <img src={image(shot, 't_screenshot_big')} alt="" loading="lazy" />}
        <b>
          {chapterName(t, track, band.chapter)}
          {layout.progress[band.chapter]?.total > 0 && (
            <small>
              {t('chapterProgress', {
                earned: number(layout.progress[band.chapter].earned),
                total: number(layout.progress[band.chapter].total),
              })}
            </small>
          )}
        </b>
      </div>
    )
  })
}

/** Over the road: the session planned for today and the guide's point of no return, when there are. */
function RoadNotes({ game, plan }: { game: CurrentGame; plan: SessionPlan | null }) {
  const t = useMessages(messages)
  const open = plan?.steps.filter((s) => !s.done) ?? []
  // The guide writes each point of no return on a line of its own.
  const points = (game.guide?.pointOfNoReturn ?? '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
  if (!open.length && !points.length) return null
  return (
    <div className="road-notes">
      {open.length > 0 && (
        <span className="road-note is-session">
          <Icon name="clock" />
          {t('sessionBar', {
            count: open.length,
            time: fmtMinutes(open.reduce((sum, s) => sum + s.minutes, 0)),
          })}
        </span>
      )}
      {points.length > 0 && (
        <details className="road-note is-warning">
          <summary>
            <Icon name="warning" />
            <b>{t('noReturnCount', { count: points.length })}</b>
            <Icon name="chevron-down" />
          </summary>
          <ul>
            {points.map((point) => (
              <li key={point}>
                <GuideText text={point} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

/** What the road opens on: the suggestion; with the platinum earned, the platinum (the player
 * stands at the goal); else the first stop ahead. */
function openingStop(layout: RoadLayout, platinum?: Trophy) {
  if (layout.next) return layout.next
  if (platinum?.earned) return platinum
  return layout.stops[layout.behind]?.trophy ?? layout.stops[0]?.trophy
}

/** The rail: lit up to the player, dashed on to the last stop; all lit once the platinum is earned. */
function RoadRail({
  goalX,
  youX,
  end,
  done,
}: {
  goalX: number
  youX: number
  end: number
  done: boolean
}) {
  return (
    <div className="road-rail" style={{ width: goalX }}>
      <i style={{ width: done ? goalX : youX }} />
      <b style={{ left: youX, width: done ? 0 : Math.max(0, end - youX) }} />
    </div>
  )
}

/** The platinum at the end of the road: the destination, or what was earned. */
function RoadGoal({
  platinum,
  x,
  order,
  onPick,
}: {
  platinum: Trophy
  x: number
  order: number
  onPick: () => void
}) {
  const t = useMessages(messages)
  return (
    <button
      type="button"
      className={`road-goal${platinum.earned ? ' is-earned' : ''}`}
      style={{ left: x }}
      onClick={onPick}
      aria-label={`${t('destination')}: ${trophyName(platinum)}`}
    >
      <small>
        <TrophyMedal type="platinum" />
        {t(platinum.earned ? 'goalDone' : 'destination')}
      </small>
      <span className="road-goal-art">
        <TrophyArt url={platinum.iconUrl} tier="platinum" eager />
      </span>
      <b>
        <span className="road-order">{number(order)}</span>
        {trophyName(platinum)}
      </b>
    </button>
  )
}

/** How much the road is drawn smaller (a phone draws it at a smaller zoom): road units to pixels. */
function roadZoom(box: HTMLElement) {
  const track = box.firstElementChild
  return (track && Number.parseFloat(getComputedStyle(track).zoom)) || 1
}

export function JourneyRoad({
  game,
  track,
  selected,
  onSelect,
  preview,
}: {
  game: CurrentGame
  track?: CampaignTrack
  selected?: Trophy
  onSelect: (trophy: Trophy) => void
  /** A game outside the library: no session route, nothing earned to celebrate. */
  preview?: boolean
}) {
  const t = useMessages(messages)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const { ref: scroller, handlers } = useDragScroll()
  useThreeStops(scroller)
  // Hidden trophies show like the others for now: there is no way to keep them secret yet.
  const shown = useMemo(
    () => ({ ...game, trophies: game.trophies.map((x) => ({ ...x, hidden: false })) }),
    [game],
  )
  const same = (a: Trophy) => (b: Trophy) => trophyKey(a) === trophyKey(b)
  const root = useRef<HTMLDivElement>(null)
  // A click on a stop frames the road and the advice under it, right below the sticky tabs.
  const pick = (trophy: Trophy) => {
    onSelect(trophy)
    requestAnimationFrame(() => {
      const box = root.current
      if (!box) return
      const tabs = document.querySelector('.journey-wide-tabs')?.getBoundingClientRect().height ?? 0
      const top = box.getBoundingClientRect().top + window.scrollY - tabs - 12
      window.scrollTo({ top, behavior: reduced ? 'instant' : 'smooth' })
    })
  }
  const layout = useMemo(() => roadLayout(game, track), [game, track])
  const plan = useSessionPlan(preview ? '' : game.np)
  const sessionOf = (trophy: Trophy) => {
    const step = plan?.steps.find(
      (s) => s.trophy === trophy.name || (!!trophy.nameEn && s.trophy === trophy.nameEn),
    )
    return step && { minutes: step.minutes, done: step.done }
  }
  const fresh = useFresh(
    game.np,
    game.trophies.filter((x) => x.earned),
  )
  const isFresh = (trophy: Trophy) => fresh.some(same(trophy))
  const { stops, next, youX, goalX, behind } = layout
  const platinum = game.trophies.find((x) => x.groupId === 'default' && x.type === 'platinum')
  const done = !!platinum?.earned
  const current = selected ?? openingStop(layout, platinum)
  const at = current ? stops.findIndex((s) => same(current)(s.trophy)) : -1
  const shownCurrent = current && shown.trophies.find(same(current))
  const choose = (i: number) => {
    const stop = stops[Math.max(0, Math.min(stops.length - 1, i))]
    if (stop) onSelect(stop.trophy)
  }
  const go = (x: number, smooth = true) => {
    const box = scroller.current
    box?.scrollTo({
      left: x * roadZoom(box) - box.clientWidth / 2,
      behavior: smooth && !reduced ? 'smooth' : 'instant',
    })
  }

  // The chosen stop stays in the middle of the road.
  const focusX = at >= 0 ? stops[at].x : current?.type === 'platinum' ? goalX : youX
  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls only when the chosen stop moves
  useEffect(() => {
    go(focusX)
  }, [focusX])

  // Back to the next stop, also when it is already chosen and only the road was scrolled away.
  const center = () => {
    if (!next) {
      if (done && platinum) onSelect(platinum)
      return go(done ? goalX : youX)
    }
    onSelect(next)
    const stop = stops.find((s) => same(next)(s.trophy))
    if (stop) go(stop.x)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    choose(at + (e.key === 'ArrowRight' ? 1 : -1))
    requestAnimationFrame(() =>
      scroller.current?.querySelector<HTMLElement>('[aria-current="step"]')?.focus(),
    )
  }

  const routeEnd = stops.at(-1)?.x ?? youX
  return (
    <div className="journey-road" ref={root}>
      <div className="road-frame">
        <RoadNotes game={game} plan={plan} />
        <div className="road-scroll" ref={scroller} {...handlers}>
          <div
            className="road-track"
            style={{ width: layout.width } as CSSProperties}
            role="toolbar"
            aria-label={t('road')}
            onKeyDown={onKey}
          >
            <RoadBands track={track} layout={layout} shots={game.game.screenshot_ids ?? []} />
            {behind > 0 && (
              <span className="road-section" style={{ left: stops[0].x - 30 }}>
                {t('behind')}
              </span>
            )}
            <RoadRail goalX={goalX} youX={youX} end={routeEnd} done={done} />
            {stops.map((stop, i) => (
              <RoadStop
                key={trophyKey(stop.trophy)}
                stop={stop}
                unit={track?.unit}
                total={track?.total}
                next={!!next && same(next)(stop.trophy)}
                chosen={i === at}
                session={sessionOf(stop.trophy)}
                fresh={isFresh(stop.trophy)}
                onSelect={pick}
              />
            ))}
            {/* "You are here" only once the journey started and while it lasts: not before the first
                trophy, not after the platinum. */}
            {!done && behind > 0 && (
              <div className="road-you" style={{ left: youX }} aria-hidden="true">
                <BuddyAvatar className="road-buddy" />
                <span>{t('you')}</span>
              </div>
            )}
            {platinum && (
              <RoadGoal
                platinum={platinum}
                x={goalX}
                order={stops.length + 1}
                onPick={() => pick(platinum)}
              />
            )}
          </div>
        </div>
        <RoadControls
          at={at + 1}
          total={stops.length}
          earned={behind}
          done={done}
          onStep={(by) => choose(at + by)}
          onCenter={center}
        />
      </div>
      <Unlocked trophies={fresh} />
      {shownCurrent && (
        <div className="road-advice">
          <RoadmapFocus
            game={shown}
            selected={shownCurrent}
            target={next && shown.trophies.find(same(next))}
            route={stops.map((s) => shown.trophies.find(same(s.trophy)) ?? s.trophy)}
            choose={onSelect}
          />
        </div>
      )}
    </div>
  )
}
