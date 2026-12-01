/** An owned game at a glance, the way a console app shows it: the name, the progress and its bar,
 * cards that open the platinum journey, the guide, the session route and the game's facts on their
 * own pages, the trophies by tier, the guide's numbers, and the trophy list. */
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { defineMessages, Language, type Translator, useMessages } from '../i18n/i18n'
import { trophyName } from '../lib/trophy-text'
import type { CurrentGame, Trophy } from '../lib/types'
import { useSessionPlan } from '../lib/use-session-plan'
import { Icon } from '../ui/icon'
import { GameAbout } from './game-showcase'
import './game-overview.css'

const messages = defineMessages({
  [Language.PtBR]: {
    journey: 'Jornada da platina',
    journeyNext: 'Próximo: {name}',
    journeyDone: 'Platina conquistada',
    journeyStart: 'O caminho até a platina, passo a passo',
    journeyPreview: 'Prévia do caminho até a platina',
    missables: { one: '{count} perdível', other: '{count} perdíveis' },
    hasMissables: 'Tem perdíveis',
    guide: 'Guia da platina',
    guideReady: 'Dicas, perdíveis e a ordem dos troféus',
    guideQueued: 'Na fila para ser escrito',
    guidePreparing: 'Sendo preparado',
    session: 'Planejar sessão',
    sessionLead: 'Um roteiro do que dá para fazer hoje',
    // A plan is on for this game: the card opens it instead of a new one.
    sessionOn: 'Seu roteiro de hoje',
    sessionOnLead: 'Passo {step} de {total}: {trophy}',
    about: 'Sobre o jogo',
    aboutLead: 'Quem fez, quando saiu e como se joga',
    map: 'Mapa',
    mapLead: {
      one: '{count} ponto para coletar, no mapa do jogo',
      other: '{count} pontos para coletar, no mapa do jogo',
    },
    tiers: 'Troféus por tipo',
    back: 'Voltar para o jogo',
  },
  [Language.En]: {
    journey: 'Platinum journey',
    journeyNext: 'Next: {name}',
    journeyDone: 'Platinum earned',
    journeyStart: 'The way to the platinum, step by step',
    journeyPreview: 'A preview of the way to the platinum',
    missables: { one: '{count} missable', other: '{count} missables' },
    hasMissables: 'Has missables',
    guide: 'Platinum guide',
    guideReady: 'Tips, missables and the trophy order',
    guideQueued: 'Queued to be written',
    guidePreparing: 'Being prepared',
    session: 'Plan a session',
    sessionLead: 'A route of what fits in today',
    sessionOn: "Today's route",
    sessionOnLead: 'Step {step} of {total}: {trophy}',
    about: 'About the game',
    aboutLead: 'Who made it, when it came out and how it plays',
    map: 'Map',
    mapLead: {
      one: "{count} spot to collect, on the game's map",
      other: "{count} spots to collect, on the game's map",
    },
    tiers: 'Trophies by tier',
    back: 'Back to the game',
  },
})

/** The pages a game's cards open, kept in the address (`?view=`), so back returns to the game. */
export type GameView = 'journey' | 'trophies' | 'guide' | 'session' | 'about' | 'map'
const VIEWS: GameView[] = ['journey', 'trophies', 'guide', 'session', 'about', 'map']

export function useGameView() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const raw = params.get('view')
  const view = VIEWS.includes(raw as GameView) ? (raw as GameView) : null
  const open = (next: GameView) =>
    setParams((p) => {
      p.set('view', next)
      return p
    })
  // Back to the game: the browser's back when the game was the page before, else drop the view.
  const close = () => {
    if (location.key !== 'default') navigate(-1)
    else
      setParams(
        (p) => {
          p.delete('view')
          return p
        },
        { replace: true },
      )
  }
  // A large screen's tabs: the trophies (no view) or one of the game's pages.
  const select = (next: GameView | null) =>
    setParams(
      (p) => {
        if (next) p.set('view', next)
        else p.delete('view')
        return p
      },
      // A tab inside the page: the page keeps its place instead of arriving as a new screen.
      { state: { inPage: true } },
    )
  return { view, open, close, select }
}

const _TIERS = ['platinum', 'gold', 'silver', 'bronze'] as const

/** The trophies the progress counts: the base game's, or with the DLC when the player chose so. */
export function countedTrophies(trophies: Trophy[], includeDlc: boolean) {
  // A catalog list may come without groups: then every trophy is the base game's.
  return includeDlc ? trophies : trophies.filter((t) => !t.groupId || t.groupId === 'default')
}

function GameLink({
  icon,
  title,
  lead,
  side,
  accent,
  expanded,
  onOpen,
}: {
  icon: string
  title: string
  lead: string
  side?: ReactNode
  accent?: boolean
  /** A row that unfolds in place instead of opening a page. */
  expanded?: boolean
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      className={`game-link${accent ? ' is-accent' : ''}${expanded !== undefined ? ' is-fold' : ''}`}
      aria-expanded={expanded}
      onClick={onOpen}
    >
      <span className="game-link-icon">
        <Icon name={icon} />
      </span>
      <span className="game-link-copy">
        <b>{title}</b>
        <small>{lead}</small>
      </span>
      {side}
      <Icon name="chevron-right" />
    </button>
  )
}

function journeyLead(t: Translator<typeof messages>, done: boolean, next?: Trophy) {
  if (done) return t('journeyDone')
  return next ? t('journeyNext', { name: trophyName(next) }) : t('journeyStart')
}

/** The journey's row: where the player is and the missables, a preview of a catalog game, or
 * closed for someone without an account. */
function JourneyRow({
  game: c,
  catalog,
  done,
  onOpen,
}: {
  game: CurrentGame
  catalog: boolean
  done: boolean
  onOpen: () => void
}) {
  const t = useMessages(messages)
  const missables = c.guide?.missables?.length ?? 0
  const hasMissables = missables > 0 || !!c.guide?.hasMissables
  const lead = catalog ? t('journeyPreview') : journeyLead(t, done, c.focus?.trophy)
  return (
    <GameLink
      accent
      icon="compass"
      title={t('journey')}
      lead={lead}
      side={
        !done && !catalog && hasMissables ? (
          <span className="game-link-pill">
            {missables ? t('missables', { count: missables }) : t('hasMissables')}
          </span>
        ) : undefined
      }
      onOpen={onOpen}
    />
  )
}

export function GameLinks({
  game: c,
  catalog,
  onOpen,
  mapCount = 0,
}: {
  game: CurrentGame
  catalog: boolean
  onOpen: (view: GameView) => void
  /** Spots on the game's interactive map; none: no map row. */
  mapCount?: number
}) {
  const t = useMessages(messages)
  const done = c.trophies.some((x) => x.type === 'platinum' && x.earned)
  const g = c.guide
  const about = [c.game.developers?.[0], c.game.release_year].filter(Boolean).join(' · ')
  const [aboutOpen, setAboutOpen] = useState(false)
  const plan = useSessionPlan(catalog || done ? '' : c.np)
  const next = plan?.steps[plan.nextIndex]
  return (
    <nav className="game-links" aria-label={c.name}>
      {/* A catalog game without its list yet has no route to preview. */}
      {(!catalog || c.trophies.length > 0) && (
        <JourneyRow game={c} catalog={catalog} done={done} onOpen={() => onOpen('journey')} />
      )}
      <GameLink
        icon="book-open"
        title={t('guide')}
        lead={g ? t('guideReady') : c.queued ? t('guideQueued') : t('guidePreparing')}
        onOpen={() => onOpen('guide')}
      />
      {mapCount > 0 && (
        <GameLink
          icon="map"
          title={t('map')}
          lead={t('mapLead', { count: mapCount })}
          onOpen={() => onOpen('map')}
        />
      )}
      {!done && !catalog && (
        <GameLink
          icon="clock"
          title={plan ? t('sessionOn') : t('session')}
          lead={
            plan && next
              ? t('sessionOnLead', {
                  step: plan.nextIndex + 1,
                  total: plan.steps.length,
                  trophy: trophyName({ name: next.trophy, nameEn: next.nameEn }),
                })
              : t('sessionLead')
          }
          accent={!!plan}
          onOpen={() => onOpen('session')}
        />
      )}
      <GameLink
        icon="info"
        title={t('about')}
        lead={about || t('aboutLead')}
        expanded={aboutOpen}
        onOpen={() => setAboutOpen((o) => !o)}
      />
      {aboutOpen && (
        <div className="game-link-panel journey-about">
          <GameAbout game={c.game} name={c.name} />
        </div>
      )}
    </nav>
  )
}

/** One of the game's own pages: a back button and its title over the content. */
export function GameSubpage({
  title,
  name,
  onBack,
  children,
}: {
  title: string
  name: string
  onBack: () => void
  children: ReactNode
}) {
  const t = useMessages(messages)
  return (
    <div className="game-subpage">
      <header className="game-subpage-head">
        <button type="button" className="game-subpage-back" aria-label={t('back')} onClick={onBack}>
          <Icon name="chevron-left" />
        </button>
        <div>
          <small>{name}</small>
          <h1>{title}</h1>
        </div>
      </header>
      {children}
    </div>
  )
}

/** The title of each of the game's pages. */
export function useViewTitle() {
  const t = useMessages(messages)
  return (view: GameView) => (view === 'trophies' ? t('tiers') : t(view))
}
