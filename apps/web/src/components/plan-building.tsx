/** While Nexo builds a session route, which takes a while: the player's buddy on a radar, the
 * game's open trophies passing through a scanner one by one (the odds are weighed trophy by
 * trophy), the four things that really happen, ticked off as they go, a clock and a hunter's tip
 * that changes. The last stage waits for the answer: nothing ever says it is done before it is.
 * Under reduced motion the reel and the radar stand still and only the stages move. */
import { type CSSProperties, useEffect, useState } from 'react'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { fmtMinutes } from '../lib/format'
import { Icon } from '../ui/icon'
import { TrophyMedal } from '../ui/trophy-medal'
import { BuddyAvatar } from './buddy-avatar'
import './plan-building.css'

const messages = defineMessages({
  [Language.PtBR]: {
    eyebrow: 'MONTANDO SEU ROTEIRO · {time}',
    title: 'Montando o roteiro de {time}…',
    stage: {
      place: 'Lendo onde você está no jogo',
      odds: 'Calculando a chance de cada troféu',
      fit: 'Escolhendo o que cabe em {time}',
      write: 'Escrevendo como fazer cada um',
    },
    tipLabel: 'Dica de caçador',
    tip: {
      missable: 'Perdível primeiro, sempre. A platina não perdoa.',
      save: 'Salve manualmente antes de qualquer escolha grande da história.',
      counter: 'Contador longo rende mais em várias sessões curtas do que numa maratona.',
      rare: 'Troféu raro nem sempre é difícil: às vezes só está escondido.',
      short: 'Sessão curta? Um troféu certo vale mais que três talvez.',
      collect: 'Colecionável se pega no caminho, não numa viagem só para ele.',
    },
  },
  [Language.En]: {
    eyebrow: 'BUILDING YOUR ROUTE · {time}',
    title: 'Building your {time} route…',
    stage: {
      place: 'Reading where you are in the game',
      odds: "Weighing each trophy's odds",
      fit: 'Picking what fits in {time}',
      write: 'Writing how to do each one',
    },
    tipLabel: "Hunter's tip",
    tip: {
      missable: 'Missables first, always. The platinum does not forgive.',
      save: 'Make a manual save before any big story choice.',
      counter: 'A long counter pays off more over short sessions than in one marathon.',
      rare: 'A rare trophy is not always hard: sometimes it is just hidden.',
      short: 'Short session? One sure trophy beats three maybes.',
      collect: 'Pick collectibles up on the way, not on a trip just for them.',
    },
  },
})

const STAGES = ['place', 'odds', 'fit', 'write'] as const
// When each stage starts, in seconds: roughly when the server gets there (a route takes about 7 s:
// the odds well under a second, the writing the rest). The last one stays on until the route arrives.
const STAGE_AT = [0, 1.5, 3.5, 5]
const TIPS = ['missable', 'save', 'counter', 'rare', 'short', 'collect'] as const
const TIP_SECONDS = 6
// Trophies on the reel: enough to fill it twice over at any width.
const REEL = 12

/** A trophy on the reel: its art when PSN has it, else its tier's medal. */
export interface ScanTrophy {
  iconUrl?: string
  type: string
}

/** Seconds since it showed, ticking once a second. */
function useElapsed() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [])
  return seconds
}

const clock = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/** The reel's trophies: the ones given, repeated to fill it; tier medals when none are. */
function reelOf(trophies: ScanTrophy[]): ScanTrophy[] {
  const base = trophies.length
    ? trophies
    : (['bronze', 'silver', 'bronze', 'gold', 'bronze', 'platinum'] as const).map((type) => ({
        type,
      }))
  return Array.from({ length: REEL }, (_, i) => base[i % base.length])
}

function Reel({ trophies, lit }: { trophies: ScanTrophy[]; lit?: boolean }) {
  // Two copies side by side, so the loop has no seam.
  const strip = [...trophies, ...trophies]
  return (
    <div className={`scan-reel${lit ? ' is-lit' : ''}`} aria-hidden="true">
      <div className="scan-strip">
        {strip.map((t, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the reel repeats the same trophies
          <span className="scan-cell" key={i}>
            {t.iconUrl ? (
              <img src={t.iconUrl} alt="" loading="lazy" draggable={false} />
            ) : (
              <TrophyMedal type={t.type} />
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

export function PlanBuilding({
  minutes,
  trophies = [],
}: {
  minutes: number
  /** The game's open trophies, for the reel; tier medals stand in without them. */
  trophies?: ScanTrophy[]
}) {
  const t = useMessages(messages)
  const seconds = useElapsed()
  const time = fmtMinutes(minutes)
  const stage = STAGE_AT.findLastIndex((at) => seconds >= at)
  const tip = TIPS[Math.floor(seconds / TIP_SECONDS) % TIPS.length]
  const reel = reelOf(trophies)
  return (
    <div className="plan-building">
      <header className="building-band">
        <span className="building-eyebrow">{t('eyebrow', { time: time.toUpperCase() })}</span>
        <span className="building-clock">{clock(seconds)}</span>
      </header>
      <h2 className="building-title">{t('title', { time })}</h2>
      <div className="building-stage">
        <div className="building-radar" aria-hidden="true">
          <i />
          <i />
          <BuddyAvatar className="building-buddy" />
        </div>
        <div className="building-scan">
          <Reel trophies={reel} />
          <Reel trophies={reel} lit />
          <span className="scan-beam" aria-hidden="true" />
          <span className="scan-lock" aria-hidden="true" />
        </div>
      </div>
      <ol className="building-stages" aria-live="polite">
        {STAGES.map((name, i) => {
          const state = i < stage ? 'done' : i === stage ? 'now' : 'next'
          return (
            <li
              key={name}
              className={`is-${state}`}
              aria-current={state === 'now' ? 'step' : undefined}
            >
              <span className="stage-mark" aria-hidden="true">
                {state === 'done' ? <Icon name="check" /> : null}
              </span>
              <span className="stage-text">{t(`stage.${name}`, { time })}</span>
              {state === 'now' ? (
                <span className="stage-bars" aria-hidden="true">
                  {[0, 1, 2, 3].map((b) => (
                    <i key={b} style={{ '--bar': b } as CSSProperties} />
                  ))}
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>
      <p className="building-tip" key={tip}>
        <Icon name="sparkles" />
        <span>
          <b>{t('tipLabel')}:</b> {t(`tip.${tip}`)}
        </span>
      </p>
    </div>
  )
}
