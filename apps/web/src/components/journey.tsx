import type { ReactNode } from 'react'
import { useApp } from '../app/app-state'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { shownProgress } from '../lib/progress'
import { tintStyle } from '../lib/tint'
import type { CurrentGame } from '../lib/types'
import { JOURNEY_WIDE, useMedia } from '../lib/use-media'
import { Sk } from '../ui/skeleton'
import { GameBackdrop, useScene } from './game-backdrop'
import { GameMap, useGameMap } from './game-map'
import {
  countedTrophies,
  GameLinks,
  GameSubpage,
  type GameView,
  useGameView,
  useViewTitle,
} from './game-overview'
import { GameAbout } from './game-showcase'
import { Guide } from './guide'
import { UnobtainableBanner } from './hero'
import { JourneyCampaign } from './journey-campaign'
import {
  CinematicHero,
  JourneyPhoneSkeleton,
  JourneyWide,
  JourneyWideSkeleton,
} from './journey-wide'
import { useNexoTarget } from './nexo-bubble'
import { nexoHref } from './tip'
import { TrophyList, TrophyListSkeleton } from './trophy-list'
import { VisitorJourney } from './visitor-journey'
import './journey.css'

const messages = defineMessages({
  [Language.PtBR]: {
    onePlan: 'Você mantém um roteiro de sessão por vez. Montar outro substitui o anterior.',
  },
  [Language.En]: {
    onePlan: 'You keep one session route at a time. Building another replaces the previous one.',
  },
})

function scopedProgress(c: CurrentGame, includeDlc: boolean) {
  return c.groups?.base
    ? shownProgress(c.groups.base, c.groups.dlc, includeDlc).progress
    : c.progress
}

/** The journey's page: the player's route; for a catalog game the preview from scratch, blurred
 * with the way in on top for someone without an account. */
function JourneyRoute({
  game: c,
  catalog,
  np,
}: {
  game: CurrentGame
  catalog: boolean
  np: string
}) {
  const visitor = useApp().me.visitor === true
  if (!catalog) {
    return <JourneyCampaign key={c.np} game={c} />
  }
  if (!c.trophies.length) return null
  if (visitor) return <VisitorJourney game={{ ...c, np }} />
  return <JourneyCampaign key={np} game={{ ...c, np }} preview />
}

/** What one of the game's own pages holds: the route (a preview for a catalog game), the guide,
 * the session route or the facts. */
function JourneyPage({
  view,
  game: c,
  plan,
  catalog,
  np,
}: {
  view: GameView
  game: CurrentGame
  plan?: ReactNode
  catalog: boolean
  np: string
}) {
  const t = useMessages(messages)
  return (
    <>
      {view === 'journey' && <JourneyRoute game={c} catalog={catalog} np={np} />}
      {view === 'guide' && (
        <section className="journey-guide is-page" id="journey-guide-section">
          {!c.guide && <GameAbout game={c.game} name={c.name} />}
          <Guide
            id="journey-guide"
            game={{
              name: c.name,
              guide: c.guide ?? null,
              trophies: c.trophies,
              np,
              deepGuide: c.deepGuide,
              queued: c.queued,
            }}
          />
        </section>
      )}
      {view === 'map' && <GameMap game={c.game.id} />}
      {view === 'about' && (
        <section className="journey-about is-page" id="journey-about">
          <GameAbout game={c.game} name={c.name} cover={false} />
        </section>
      )}
      {view === 'session' && !catalog && (
        <section className="journey-session" id="journey-session">
          <p>{t('onePlan')}</p>
          {plan}
        </section>
      )}
    </>
  )
}

/** Keep the same trophy list and guide content inside either desktop frame. */
function JourneyDeskPage(props: {
  view: GameView
  game: CurrentGame
  plan?: ReactNode
  catalog: boolean
  np: string
  trophies: ReactNode
}) {
  return props.view === 'trophies' ? props.trophies : <JourneyPage {...props} />
}

/** The game's trophy list: with the player's progress, or the catalog's for a game not owned. */
function JourneyTrophies({ game: c, catalog }: { game: CurrentGame; catalog: boolean }) {
  return (
    <section className="card journey-trophies" id="journey-trophies">
      <TrophyList
        trophies={c.trophies}
        np={catalog ? null : c.np}
        askGame={catalog ? { id: c.game.id, name: c.name } : undefined}
        prefix="journey-t"
        guide={c.guide}
      />
    </section>
  )
}

/** The tab a large screen opens: the one asked for, else the journey when it can be walked, else
 * the guide when there is one (what someone without an account came for), else the trophies. */
function deskTabOf(
  asked: GameView | null,
  visitor: boolean,
  trophies: number,
  guide: boolean,
): GameView {
  if (asked) return asked
  if (!visitor && trophies > 0) return 'journey'
  return guide ? 'guide' : 'trophies'
}

/** The page a phone opens: the trophy list is the overview's own there. */
function phoneView(asked: GameView | null, wide: boolean) {
  return asked === 'trophies' && !wide ? null : asked
}

/** A game's screen on a phone: the hero, then the links to the journey, the guide and the rest,
 * and the trophy list. */
function PhoneGameScreen({
  game: c,
  progress,
  includeDlc,
  back,
  catalog,
  onOpen,
  mapCount,
  trophies,
  similar,
}: {
  game: CurrentGame
  progress: number
  includeDlc: boolean
  back?: ReactNode
  catalog?: ReactNode
  onOpen: (view: GameView) => void
  mapCount: number
  trophies: ReactNode
  similar?: ReactNode
}) {
  return (
    <div className="journey is-cinematic is-phone" style={tintStyle(c.game.tint)}>
      <CinematicHero
        key={c.np}
        game={c}
        trophies={countedTrophies(c.trophies, includeDlc)}
        progress={progress}
        actions={back}
        catalog={catalog}
        onTab={onOpen}
      />
      <div className="journey-phone-body">
        <UnobtainableBanner guide={c.guide} />
        <GameLinks game={c} catalog={!!catalog} onOpen={onOpen} mapCount={mapCount} />
        {trophies}
      </div>
      {similar}
    </div>
  )
}

/** The one game page, whether opened from PSN presence, the library or the catalog: the game at a
 * glance, and its journey, guide, session route and facts on their own pages. A catalog game (not
 * in the library) passes `catalog`: its actions under the head, totals instead of progress, the
 * journey as a preview, Nexo and the guide on the catalog game, and no session route. */
export function Journey({
  game: c,
  plan,
  similar,
  back,
  catalog,
  trophies,
}: {
  game: CurrentGame
  plan?: ReactNode
  similar?: ReactNode
  back?: ReactNode
  catalog?: ReactNode
  /** In place of the trophy list, e.g. while a catalog game's list is not on PSN yet. */
  trophies?: ReactNode
}) {
  const includeDlc = useApp().me.includeDlcProgress
  const progress = scopedProgress(c, includeDlc)
  const shots = c.game.screenshot_ids ?? []
  const [scene] = useScene(shots.length)
  // Nexo and the guide talk about a catalog game by the game, an owned one by its PSN list.
  const np = catalog ? c.game.id : c.np
  // The floating Nexo opens on this game while its page is open.
  useNexoTarget(np ? nexoHref(np, c.name) : null)
  const { view: asked, open, close, select } = useGameView()
  const wide = useMedia(JOURNEY_WIDE)
  // The trophy list is the game screen's own on a phone: its page is the game screen there.
  const view = phoneView(asked, wide)
  const title = useViewTitle()
  const visitor = useApp().me.visitor === true
  // The journey opens first on a large screen, unless it is closed (no account) or there is no
  // list to walk yet: then the guide.
  const deskTab = deskTabOf(asked, visitor, c.trophies.length, !!c.guide)
  const gameMap = useGameMap(c.game.id)
  const mapCount = gameMap.loaded.state === 'ready' ? gameMap.loaded.map.points.length : 0
  const trophyList = trophies ?? <JourneyTrophies game={c} catalog={!!catalog} />
  // A large screen: the hero, the game's pages as tabs under it.
  if (wide)
    return (
      <div className="journey is-cinematic" style={tintStyle(c.game.tint)}>
        <JourneyWide
          game={c}
          trophies={countedTrophies(c.trophies, includeDlc)}
          progress={progress}
          tab={deskTab}
          onTab={select}
          actions={back}
          catalog={catalog}
          hasMap={mapCount > 0}
        >
          <JourneyDeskPage
            view={deskTab}
            game={c}
            plan={plan}
            catalog={!!catalog}
            np={np}
            trophies={trophyList}
          />
        </JourneyWide>
        {similar}
      </div>
    )
  // A phone: the game screen, and each of its pages on its own.
  if (!view)
    return (
      <PhoneGameScreen
        game={c}
        progress={progress}
        includeDlc={includeDlc}
        back={back}
        catalog={catalog}
        onOpen={open}
        mapCount={mapCount}
        trophies={trophyList}
        similar={similar}
      />
    )
  return (
    <div className="journey" style={tintStyle(c.game.tint)}>
      <GameBackdrop src={c.game.art_url ?? c.icon} shots={shots} at={scene} tint={c.game.tint} />
      <GameSubpage title={title(view)} name={c.name} onBack={close}>
        <JourneyPage view={view} game={c} plan={plan} catalog={!!catalog} np={np} />
      </GameSubpage>
    </div>
  )
}

/** The overview's shape while progress is being loaded: the head, the cards, the tiers and the
 * trophy list. */
export function JourneySkeleton({ back }: { back?: ReactNode }) {
  const wide = useMedia(JOURNEY_WIDE)
  const { view } = useGameView()
  if (wide) return <JourneyWideSkeleton back={back} />
  const links = (
    <>
      <div className="game-links">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="game-link">
            <Sk w="34px" h={34} style={{ flex: 'none' }} />
            <span className="game-link-copy">
              <Sk w={`${40 + i * 8}%`} h={14} />
              <Sk w="65%" h={11} />
            </span>
          </div>
        ))}
      </div>
      <section className="card journey-trophies">
        <TrophyListSkeleton />
      </section>
    </>
  )
  // The game's own screen: the hero and the links under it, as it arrives.
  if (!view) return <JourneyPhoneSkeleton back={back}>{links}</JourneyPhoneSkeleton>
  // One of the game's pages: its head, then the road and its advice for the journey, or the page.
  return (
    <div className="journey" aria-busy="true">
      <div className="game-subpage">
        <header className="game-subpage-head">
          <Sk w="44px" h={44} style={{ flex: 'none', borderRadius: 'var(--radius-round)' }} />
          <div>
            <Sk w="120px" h={12} />
            <Sk w="180px" h={22} />
          </div>
        </header>
        <div className="journey-subpage-skeleton">
          {view === 'journey' && (
            <>
              <Sk w="90px" h={12} />
              <Sk w="75%" h={30} />
              <Sk w="95%" h={14} />
              <Sk w="85%" h={14} />
            </>
          )}
          <Sk h={view === 'journey' ? 292 : 220} />
          <Sk h={260} />
        </div>
      </div>
    </div>
  )
}
