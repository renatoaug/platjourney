import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { trophyWhen } from '../../../../shared/journey/places'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { campaignStep } from '../lib/campaign-text'
import { campaignOrder, campaignTrack, chapterNow } from '../lib/campaign-track'
import { fmtHours, fmtPlayTime, number, pct } from '../lib/format'
import { trophyDetail, trophyName } from '../lib/trophy-text'
import type { CurrentGame, Trophy } from '../lib/types'
import { useMedia } from '../lib/use-media'
import { Icon } from '../ui/icon'
import { repeat, Sk } from '../ui/skeleton'
import { TrophyArt } from '../ui/trophy-art'
import { TrophyMedal } from '../ui/trophy-medal'
import { ScenesButton } from './game-backdrop'
import type { GameView } from './game-overview'
import { image } from './game-showcase'
import { UnobtainableBanner } from './hero'
import { JourneyLink } from './journey-link'
import { SharePlatinum } from './share-platinum'
import { nexoHref } from './tip'
import './trophy-roadmap.css'
import './journey-campaign.css'
import './journey-wide.css'

const messages = defineMessages({
  [Language.PtBR]: {
    games: 'Seus jogos',
    journey: 'Sua jornada até a platina',
    inProgress: 'Em andamento',
    completed: 'Platina conquistada',
    next: 'Próximo troféu',
    youIn: 'Você está no',
    chapterDone: '{chapter} concluído',
    played: '{hours} jogadas',
    factDifficulty: 'dificuldade',
    factHours: 'até a platina',
    factMissables: { one: 'perdível', other: 'perdíveis' },
    factRating: 'nota',
    remaining: { one: '{count} restante', other: '{count} restantes' },
    trophies: 'de {total} troféus',
    progress: 'Progresso dos troféus',
    tiers: 'Troféus por categoria',
    tier: { platinum: 'Platina', gold: 'Ouro', silver: 'Prata', bronze: 'Bronze' },
    available: 'Disponível na {step}',
    later: 'Abre na {step}',
    players: 'Jogadores com ele',
    where: 'Onde abre',
    anytime: 'Mundo aberto',
    session: 'Montar sessão',
    ask: 'Perguntar ao Nexo',
    completeLead: 'Mais uma conquista para a sua história.',
    noSuggestion: 'Explore o caminho até a sua próxima conquista.',
    guide: 'Abrir guia',
    scenes: 'Cenas do jogo',
    previous: 'Cena anterior',
    following: 'Próxima cena',
    pause: 'Pausar cenas',
    resume: 'Retomar cenas',
    manual: 'Cenas manuais · movimento reduzido',
    page: {
      guide: {
        eyebrow: 'Guia',
        title: 'Guia da platina',
        lead: 'Dicas, perdíveis e a ordem dos troféus, pesquisados nas melhores fontes.',
      },
      trophies: {
        eyebrow: 'Troféus',
        title: 'Todos os troféus',
        lead: 'Cada troféu do jogo, com o que ele pede, a raridade e o seu progresso.',
      },
      map: {
        eyebrow: 'Mapa',
        title: 'Mapa do jogo',
        lead: 'Colecionáveis e atividades no mapa, com o que você já marcou.',
      },
      session: {
        eyebrow: 'Sessão',
        title: 'Roteiro da sessão',
        lead: 'Você mantém um roteiro de sessão por vez. Montar outro substitui o anterior.',
      },
      about: {
        eyebrow: 'Sobre',
        title: 'Sobre o jogo',
        lead: 'Quem fez, quando saiu e como se joga.',
      },
    },
    tabs: 'Páginas do jogo',
    tab: {
      journey: 'Jornada',
      guide: 'Guia',
      trophies: 'Troféus',
      map: 'Mapa',
      session: 'Sessão',
      about: 'Sobre',
    },
  },
  [Language.En]: {
    games: 'Your games',
    journey: 'Your journey to platinum',
    inProgress: 'In progress',
    completed: 'Platinum earned',
    next: 'Next trophy',
    youIn: 'You are in',
    chapterDone: '{chapter} done',
    played: '{hours} played',
    factDifficulty: 'difficulty',
    factHours: 'to platinum',
    factMissables: { one: 'missable', other: 'missables' },
    factRating: 'rating',
    remaining: { one: '{count} remaining', other: '{count} remaining' },
    trophies: 'of {total} trophies',
    progress: 'Trophy progress',
    tiers: 'Trophies by tier',
    tier: { platinum: 'Platinum', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' },
    available: 'Available at {step}',
    later: 'Opens at {step}',
    players: 'Players who have it',
    where: 'Where it opens',
    anytime: 'Open world',
    session: 'Plan a session',
    ask: 'Ask Nexo',
    completeLead: 'One more achievement for your story.',
    noSuggestion: 'Explore the path to your next achievement.',
    guide: 'Open guide',
    scenes: 'Game scenes',
    previous: 'Previous scene',
    following: 'Next scene',
    pause: 'Pause scenes',
    resume: 'Resume scenes',
    manual: 'Manual scenes · reduced motion',
    page: {
      guide: {
        eyebrow: 'Guide',
        title: 'Platinum guide',
        lead: 'Tips, missables and the trophy order, researched from the best sources.',
      },
      trophies: {
        eyebrow: 'Trophies',
        title: 'All trophies',
        lead: 'Every trophy in the game, with what it asks, its rarity and your progress.',
      },
      map: {
        eyebrow: 'Map',
        title: 'Game map',
        lead: 'Collectibles and activities on the map, with what you already marked.',
      },
      session: {
        eyebrow: 'Session',
        title: 'Session route',
        lead: 'You keep one session route at a time. Building another replaces the previous one.',
      },
      about: {
        eyebrow: 'About',
        title: 'About the game',
        lead: 'Who made it, when it came out and how it plays.',
      },
    },
    tabs: 'Game pages',
    tab: {
      journey: 'Journey',
      guide: 'Guide',
      trophies: 'Trophies',
      map: 'Map',
      session: 'Session',
      about: 'About',
    },
  },
})

const TIERS = ['platinum', 'gold', 'silver', 'bronze'] as const
/** The title keeps its real spelling; the trailing words carry the artwork's warm highlight. */
function GameTitle({ name }: { name: string }) {
  const words = name.split(' ')
  const split = Math.ceil(words.length / 2)
  return (
    <h1>
      {words.slice(0, split).join(' ')} <span>{words.slice(split).join(' ')}</span>
    </h1>
  )
}

/** The player's progress and the four tiers; for a game outside the library, only how many there are. */
function PlatinumHud({
  trophies,
  progress,
  totals,
}: {
  trophies: Trophy[]
  progress: number
  totals?: boolean
}) {
  const t = useMessages(messages)
  const earned = trophies.filter((x) => x.earned).length
  const value = pct(progress)
  return (
    <div className={`journey-hud${totals ? ' is-totals' : ''}`}>
      {!totals && (
        <div className="journey-hud-meter">
          <div
            className="journey-hud-ring"
            style={{ '--progress': `${value}%` } as CSSProperties}
            role="progressbar"
            aria-label={t('progress')}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <b>{number(value)}%</b>
          </div>
          <div className="journey-hud-copy">
            <strong>
              {number(earned)} {t('trophies', { total: number(trophies.length) })}
            </strong>
            <span>{t('remaining', { count: trophies.length - earned })}</span>
            <div className="journey-xp" aria-hidden="true">
              <i style={{ width: `${value}%` }} />
            </div>
          </div>
        </div>
      )}
      <dl className="journey-loot" aria-label={t('tiers')}>
        {TIERS.map((tier) => {
          const all = trophies.filter((x) => x.type === tier)
          return (
            <div key={tier} className={`journey-slot is-${tier}`}>
              <dt>
                <TrophyMedal type={tier} />
                <span>{t(`tier.${tier}`)}</span>
              </dt>
              <dd>
                {totals ? (
                  number(all.length)
                ) : (
                  <>
                    {number(all.filter((x) => x.earned).length)}
                    <span>/{number(all.length)}</span>
                  </>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

function QuestStats({ trophy, when }: { trophy: Trophy; when?: ReturnType<typeof trophyWhen> }) {
  const t = useMessages(messages)
  const rate = trophy.earnedRate
  return (
    <dl className="journey-quest-stats">
      <div>
        <dt>{t('players')}</dt>
        <dd className={rate != null ? 'is-accent' : undefined}>
          {rate != null ? (
            <>
              {number(Math.round(rate * 10) / 10)}
              <small>%</small>
            </>
          ) : (
            '—'
          )}
        </dd>
      </div>
      <div>
        <dt>{t('where')}</dt>
        <dd>{when ? campaignStep(when.unit, when.from) : t('anytime')}</dd>
      </div>
    </dl>
  )
}

function ActiveQuest({ game, onTab }: { game: CurrentGame; onTab: (view: GameView) => void }) {
  const t = useMessages(messages)
  const { next, done } = campaignOrder(game)
  const when = next && trophyWhen(next, game.trophies, game.guide)
  return (
    <article className="journey-quest" aria-label={t(done ? 'completed' : 'next')}>
      <div className="journey-quest-label">
        <Icon name={done ? 'check' : 'target'} />
        {t(done ? 'completed' : 'next')}
      </div>
      {next ? (
        <>
          <div className="journey-quest-head">
            <span className="journey-quest-art">
              <TrophyArt key={next.iconUrl} url={next.iconUrl} tier={next.type} eager />
            </span>
            <div>
              <h2>{trophyName(next)}</h2>
              <p>{trophyDetail(next)}</p>
            </div>
          </div>
          <QuestStats trophy={next} when={when} />
          {when && (
            <p className="journey-quest-place">
              {t((when.at ?? 0) >= when.from ? 'available' : 'later', {
                step: campaignStep(when.unit, when.from).toLowerCase(),
              })}
              {' · '}
              {t(`tier.${next.type}`)}
            </p>
          )}
          <div className="journey-quest-actions">
            <button type="button" className="button" onClick={() => onTab('session')}>
              <Icon name="play" />
              {t('session')}
            </button>
            <JourneyLink className="button secondary" to={nexoHref(game.np, game.name, next.name)}>
              <Icon name="nexo" />
              {t('ask')}
            </JourneyLink>
          </div>
        </>
      ) : (
        <>
          <TrophyMedal type="platinum" className="journey-quest-finale" />
          <p>{t(done ? 'completeLead' : 'noSuggestion')}</p>
          <button type="button" className="button secondary" onClick={() => onTab('guide')}>
            {t('guide')}
            <Icon name="arrow" />
          </button>
        </>
      )}
    </article>
  )
}

function SceneControls({
  shots,
  at,
  name,
  go,
  reduced,
  paused,
  onPause,
}: {
  shots: string[]
  at: number
  name: string
  go: (n: number) => void
  reduced: boolean
  paused: boolean
  onPause: () => void
}) {
  const t = useMessages(messages)
  if (!shots.length) return null
  return (
    <fieldset className="journey-scene-controls" aria-label={t('scenes')}>
      <span>
        {number(at + 1)} / {number(shots.length)}
      </span>
      {shots.length > 1 && (
        <>
          <button
            type="button"
            className="journey-icon-button"
            aria-label={t('previous')}
            onClick={() => go(at - 1)}
          >
            <Icon name="chevron-left" />
          </button>
          <button
            type="button"
            className="journey-icon-button"
            aria-label={t(reduced ? 'manual' : paused ? 'resume' : 'pause')}
            aria-pressed={paused || reduced}
            disabled={reduced}
            onClick={onPause}
          >
            <Icon name={paused || reduced ? 'play' : 'pause'} />
          </button>
          <button
            type="button"
            className="journey-icon-button"
            aria-label={t('following')}
            onClick={() => go(at + 1)}
          >
            <Icon name="chevron-right" />
          </button>
        </>
      )}
      <ScenesButton shots={shots} at={at} name={name} onGo={go} compact />
    </fieldset>
  )
}

/** The hero's left side: the cover (a phone shows it), the name, where the player is, the
 * progress or the totals, the facts, and the catalog's actions or the platinum's share. */
function HeroTitle({
  game,
  trophies,
  progress,
  catalog,
}: {
  game: CurrentGame
  trophies: Trophy[]
  progress: number
  catalog?: ReactNode
}) {
  const t = useMessages(messages)
  const done = game.trophies.some((x) => x.type === 'platinum' && x.earned)
  return (
    <div className="journey-cinema-title">
      {game.game.cover_url && (
        <img className="journey-cinema-cover" src={game.game.cover_url} alt="" />
      )}
      <div className="journey-cinema-kicker">
        <span>{game.platform}</span>
        {!catalog && (
          <small>
            <i />
            {t(done ? 'completed' : 'inProgress')}
          </small>
        )}
      </div>
      <span className="journey-cinema-eyebrow">{t('journey')}</span>
      <GameTitle name={game.name} />
      {!catalog && <CampaignPosition game={game} />}
      {/* A game whose list PSN does not have yet: no tiers to count. */}
      {trophies.length > 0 && (
        <PlatinumHud trophies={trophies} progress={progress} totals={!!catalog} />
      )}
      <HeroFacts game={game} />
      {catalog && <div className="journey-cinema-cta">{catalog}</div>}
      {!catalog && done && (
        <div className="journey-cinema-cta">
          <SharePlatinum gameId={game.game.id} name={game.name} labeled />
        </div>
      )}
    </div>
  )
}

/** Where the player is in the story, only when the trophies prove it: the chapter (see chapterNow),
 * never a mission, which would only be the last one with a trophy. */
function CampaignPosition({ game }: { game: CurrentGame }) {
  const t = useMessages(messages)
  const now = chapterNow(campaignTrack(game))
  const played = game.hoursPlayed != null && t('played', { hours: fmtHours(game.hoursPlayed) })
  if (!now && !played) return null
  const chapter = now && campaignStep('chapter', number(now.number))
  return (
    <p className="journey-cinema-position">
      {now &&
        (now.done ? (
          t('chapterDone', { chapter: chapter ?? '' })
        ) : (
          <>
            {t('youIn')} <b>{chapter}</b>
          </>
        ))}
      {played && (
        <span>
          {now ? ' · ' : ''}
          {played}
        </span>
      )}
    </p>
  )
}

function HeroFacts({ game }: { game: CurrentGame }) {
  const t = useMessages(messages)
  const guide = game.guide
  const missables = guide?.missables?.length ?? 0
  return (
    <p className="journey-cinema-facts">
      {!!guide?.difficulty && (
        <span>
          <b>{number(guide.difficulty)}/10</b> {t('factDifficulty')}
        </span>
      )}
      {!!guide?.hours && (
        <span>
          <b>~{fmtPlayTime(guide.hours)}</b> {t('factHours')}
        </span>
      )}
      {guide && (
        <span className={missables ? 'is-warning' : undefined}>
          <b>{number(missables)}</b> {t('factMissables', { count: missables })}
        </span>
      )}
      {game.game.rating != null && (
        <span>
          <b>{number(Math.round(game.game.rating))}</b> {t('factRating')}
        </span>
      )}
    </p>
  )
}

export function CinematicHero({
  game,
  trophies,
  progress,
  actions,
  catalog,
  onTab,
}: {
  game: CurrentGame
  trophies: Trophy[]
  progress: number
  actions?: ReactNode
  /** A game outside the library: its actions (save it, the store) in place of the next trophy,
   * and how many trophies there are in place of progress. */
  catalog?: ReactNode
  onTab: (view: GameView) => void
}) {
  const t = useMessages(messages)
  const shots = game.game.screenshot_ids ?? []
  const [scene, setScene] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const hero = useRef<HTMLElement>(null)
  const _done = game.trophies.some((x) => x.type === 'platinum' && x.earned)
  const at = scene % Math.max(1, shots.length)
  const go = (n: number) => setScene((n + shots.length) % shots.length)
  useEffect(() => {
    if (!hero.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(hero.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (shots.length < 2 || paused || reduced || !visible) return
    const timer = setInterval(() => {
      if (!document.hidden) setScene((n) => (n + 1) % shots.length)
    }, 9000)
    return () => clearInterval(timer)
  }, [shots.length, paused, reduced, visible])
  return (
    <header
      ref={hero}
      className={`journey-cinema${paused || reduced || !visible ? ' is-paused' : ''}`}
    >
      <div className="journey-cinema-scenes" aria-hidden="true">
        {shots.length
          ? shots.map((shot, i) => (
              <img
                key={shot}
                className={i === at ? 'is-active' : ''}
                src={image(shot, 't_1080p')}
                alt=""
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            ))
          : (game.game.art_url ?? game.icon) && (
              <img className="is-active" src={game.game.art_url ?? game.icon} alt="" />
            )}
      </div>
      <div className="journey-cinema-inner">
        <div className="journey-cinema-top">
          <div className="journey-breadcrumb">
            {actions ?? <Link to="/games">{t('games')}</Link>}
            <span>/</span>
            <b>{game.name}</b>
          </div>
          <SceneControls
            shots={shots}
            at={at}
            name={game.name}
            go={go}
            reduced={reduced}
            paused={paused}
            onPause={() => setPaused(!paused)}
          />
        </div>
        <div className="journey-cinema-content">
          <HeroTitle game={game} trophies={trophies} progress={progress} catalog={catalog} />
          {!catalog && <ActiveQuest game={game} onTab={onTab} />}
        </div>
      </div>
    </header>
  )
}

/** The number keys open the tabs, as their labels show; never while typing in a field. */
function useTabKeys(tabs: GameView[], onTab: (view: GameView) => void) {
  const latest = useRef({ tabs, onTab })
  latest.current = { tabs, onTab }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]'))
        return
      const view = latest.current.tabs[Number(e.key) - 1]
      if (view) latest.current.onTab(view)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
}

/** Owned games above the tablet breakpoint. Mobile and catalog pages keep their existing tree. */
export function JourneyWide({
  game,
  trophies,
  progress,
  tab,
  onTab,
  actions,
  catalog,
  hasMap,
  children,
}: {
  game: CurrentGame
  trophies: Trophy[]
  progress: number
  tab: GameView
  onTab: (view: GameView) => void
  actions?: ReactNode
  /** A game outside the library: see CinematicHero. It has no session route. */
  catalog?: ReactNode
  hasMap: boolean
  children: ReactNode
}) {
  const t = useMessages(messages)
  const nav = useRef<HTMLElement>(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    if (!nav.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(entry.boundingClientRect.top <= 0),
      { threshold: [1], rootMargin: '-1px 0px 0px' },
    )
    observer.observe(nav.current)
    return () => observer.disconnect()
  }, [])
  const tabs: GameView[] = [
    // Without a trophy list there is no journey to walk yet.
    ...(trophies.length ? ['journey' as const] : []),
    'guide',
    'trophies',
    ...(hasMap ? ['map' as const] : []),
    ...(catalog ? [] : ['session' as const]),
    'about',
  ]
  useTabKeys(tabs, onTab)
  return (
    <div className="journey-wide">
      <CinematicHero
        key={game.np}
        game={game}
        trophies={trophies}
        progress={progress}
        actions={actions}
        catalog={catalog}
        onTab={onTab}
      />
      {/* Where the tab bar sits before it sticks: a tab change scrolls back to here at most. */}
      <div data-page-tabs aria-hidden="true" />
      <nav
        ref={nav}
        className={`journey-wide-tabs${stuck ? ' is-stuck' : ''}`}
        aria-label={t('tabs')}
      >
        <div className="journey-wide-tab-list">
          {tabs.map((view, i) => (
            <button
              key={view}
              type="button"
              aria-current={view === tab ? 'page' : undefined}
              aria-keyshortcuts={String(i + 1)}
              onClick={() => onTab(view)}
            >
              <kbd>{i + 1}</kbd>
              {t(`tab.${view}`)}
              {view === 'trophies' && <small>{number(trophies.length)}</small>}
            </button>
          ))}
        </div>
        <span className="journey-wide-mini">
          <span>{game.name}</span>
          {!catalog && (
            <>
              <span className="journey-xp" aria-hidden="true">
                <i style={{ width: `${pct(progress)}%` }} />
              </span>
              <b>{number(pct(progress))}%</b>
            </>
          )}
        </span>
      </nav>
      <div className="journey-wide-body">
        <UnobtainableBanner guide={game.guide} />
        {tab !== 'journey' && (
          <header className="campaign-heading journey-page-heading">
            <div>
              <span className="campaign-eyebrow">{t(`page.${tab}.eyebrow`)}</span>
              <h2>{t(`page.${tab}.title`)}</h2>
              {tab !== 'about' && <p>{t(`page.${tab}.lead`)}</p>}
            </div>
          </header>
        )}
        {children}
      </div>
    </div>
  )
}

/** The hero while the game loads, built from its own classes so nothing moves when it arrives: the
 * way back and the pictures, the name, the progress, the tiers and the facts; on a large screen
 * the next trophy beside them, on a phone the cover beside the name. */
function CinemaSkeleton({ phone, back }: { phone?: boolean; back?: ReactNode }) {
  return (
    <header className="journey-cinema">
      <div className="journey-cinema-inner">
        <div className="journey-cinema-top">
          {back ? (
            <div className="journey-breadcrumb">{back}</div>
          ) : (
            <Sk w={phone ? 84 : 220} h={20} />
          )}
          <Sk w={phone ? 64 : 300} h={44} />
        </div>
        <div className="journey-cinema-content">
          <div className="journey-cinema-title">
            {phone && <span className="journey-cinema-cover sk" />}
            <div className="journey-cinema-kicker">
              <Sk w={52} h={26} />
              <Sk w={110} h={14} />
            </div>
            <span className="journey-cinema-eyebrow">
              <Sk w="90%" h={12} />
            </span>
            <div className="journey-wide-skeleton-name">
              <Sk w="85%" h={phone ? 28 : 64} />
              <Sk w="55%" h={phone ? 28 : 64} />
            </div>
            <p className="journey-cinema-position">
              <Sk w={170} h={14} />
            </p>
            <div className="journey-hud">
              <div className="journey-hud-meter">
                <Sk w={72} h={72} />
                <div className="journey-hud-copy">
                  <Sk w={150} h={24} />
                  <Sk w={100} h={16} />
                  <Sk w={190} h={6} />
                </div>
              </div>
              <div className="journey-loot">
                {repeat(4, () => (
                  <div className="journey-slot">
                    <Sk w={phone ? 22 : 30} h={phone ? 22 : 30} />
                    {!phone && <Sk w="50%" h={14} />}
                  </div>
                ))}
              </div>
            </div>
            <p className="journey-cinema-facts">
              {repeat(4, () => (
                <span>
                  <Sk w={phone ? 36 : 44} h={16} />
                  <Sk w={phone ? '80%' : 64} h={12} />
                </span>
              ))}
            </p>
          </div>
          {!phone && (
            <div className="journey-quest">
              <Sk w="40%" h={14} />
              <div className="journey-wide-skeleton-quest">
                <Sk w={84} h={84} />
                <div>
                  <Sk w="70%" h={26} />
                  <Sk w="90%" h={14} />
                </div>
              </div>
              <Sk h={44} />
              <Sk h={44} />
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

/** The large-screen journey while it loads: the hero, the tabs and the road with what sits under it. */
export function JourneyWideSkeleton({ back }: { back?: ReactNode }) {
  return (
    <div className="journey is-cinematic journey-wide-skeleton" aria-busy="true">
      <div className="journey-wide">
        <CinemaSkeleton back={back} />
        <nav className="journey-wide-tabs">
          <div className="journey-wide-tab-list">
            {repeat(6, () => (
              <Sk w={88} h={16} />
            ))}
          </div>
        </nav>
        <div className="journey-wide-body">
          <div className="journey-wide-skeleton-campaign">
            <div>
              <Sk w={90} h={12} />
              <Sk w="40%" h={40} />
              <Sk w="55%" h={16} />
            </div>
            <Sk h={427} />
            <Sk h={232} />
            <div className="journey-wide-skeleton-panels">
              <Sk h={420} />
              <Sk h={420} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** An owned game's phone screen while it loads: the hero, then where the links and the list go. */
export function JourneyPhoneSkeleton({
  back,
  children,
}: {
  back?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="journey is-cinematic is-phone journey-wide-skeleton" aria-busy="true">
      <CinemaSkeleton phone back={back} />
      <div className="journey-phone-body">{children}</div>
    </div>
  )
}
