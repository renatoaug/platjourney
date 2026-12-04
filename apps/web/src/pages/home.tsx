/** Home: a greeting with the player's numbers, the console (the games, the one played first, on
 * their art), the radar, the year's goal, Nexo's latest, the community, the invites and the
 * releases. A wide screen sets the numbers beside the greeting and the goal and the community in a
 * rail; a phone and a tablet read the markup's order in one column. */
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useApp } from '../app/app-state'
import { Page } from '../app/page'
import { AnnualGoal, AnnualGoalSkeleton } from '../components/annual-goal'
import { CommunityHighlights } from '../components/community/community-highlights'
import { Console, ConsoleSkeleton } from '../components/console'
import { GameCardsSkeleton, RadarCard } from '../components/game-cards'
import { PushInvite } from '../components/push-invite'
import { Releases } from '../components/releases'
import { SkinsInvite } from '../components/skins-invite'
import { StatTiles, StatTilesSkeleton } from '../components/stat-tiles'
import { TipItem, TipSkeleton } from '../components/tip'
import { defineMessages, getLocale, Language, type Translator, useMessages } from '../i18n/i18n'
import type { ProfileSummary } from '../lib/types'
import { Icon } from '../ui/icon'
import { repeat } from '../ui/skeleton'
import { EmptyState } from '../ui/states'
import './home.css'

const messages = defineMessages({
  [Language.PtBR]: {
    greeting: {
      morning: 'Bom dia, {name}.',
      afternoon: 'Boa tarde, {name}.',
      evening: 'Boa noite, {name}.',
    },
    titleFallback: 'Sua próxima conquista.',
    tilesLabel: 'Suas conquistas',
    radarEyebrow: 'CONTINUE A JORNADA',
    radarTitle: 'No radar da platina',
    seeLibrary: 'Ver biblioteca',
    radarEmptyTitle: 'Nada no radar ainda',
    radarEmpty:
      'Os jogos que você começar e ainda não platinou aparecem aqui, do mais perto ao mais longe da platina.',
    findGame: 'Procurar um jogo',
    tipsEyebrow: 'NO SEU RITMO',
    tipsTitle: 'Últimas do Nexo',
    seeHistory: 'Ver histórico',
    tipsEmptyTitle: 'O Nexo ainda não falou',
    tipsEmpty: 'Quando você jogar, as dicas e os avisos dele aparecem aqui.',
  },
  [Language.En]: {
    greeting: {
      morning: 'Good morning, {name}.',
      afternoon: 'Good afternoon, {name}.',
      evening: 'Good evening, {name}.',
    },
    titleFallback: 'Your next achievement.',
    tilesLabel: 'Your achievements',
    radarEyebrow: 'KEEP THE JOURNEY GOING',
    radarTitle: 'On the platinum radar',
    seeLibrary: 'See library',
    radarEmptyTitle: 'Nothing on the radar yet',
    radarEmpty:
      'The games you start and have not platinumed show up here, from closest to farthest from the platinum.',
    findGame: 'Find a game',
    tipsEyebrow: 'AT YOUR PACE',
    tipsTitle: 'Latest from Nexo',
    seeHistory: 'See history',
    tipsEmptyTitle: 'Nexo has not spoken yet',
    tipsEmpty: 'When you play, its tips and notices show up here.',
  },
})

const greeting = (t: Translator<typeof messages>, onlineId: string) => {
  const hour = new Date().getHours()
  return t(hour < 12 ? 'greeting.morning' : hour < 18 ? 'greeting.afternoon' : 'greeting.evening', {
    name: onlineId,
  })
}

/** `releases` and `community` replace their own requests (stories pass them in a fixed state). */
export function Home({
  releases = <Releases />,
  community = <CommunityHighlights />,
}: {
  releases?: ReactNode
  community?: ReactNode
} = {}) {
  const t = useMessages(messages)
  const { data } = useApp()
  // The profile is missing while PSN has not answered for this player.
  const profile = data?.profile as ProfileSummary | null | undefined
  const tips = data?.tips.filter((tip) => tip.kind !== 'chat').slice(0, 3)

  const today = new Date().toLocaleDateString(getLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <Page path="/">
      <div className="home">
        <header className="home-head">
          <span className="eyebrow home-date">{today}</span>
          <h1 id="home-title">{profile ? greeting(t, profile.onlineId) : t('titleFallback')}</h1>
        </header>
        <div id="home-hero" className="home-hero">
          {data ? <Console data={data} /> : <ConsoleSkeleton />}
        </div>
        <section className="tiles home-stats" id="tiles" aria-label={t('tilesLabel')}>
          {data ? (
            <StatTiles profile={profile ?? null} goals={data.goals} />
          ) : (
            <StatTilesSkeleton />
          )}
        </section>
        <div className="dashboard-bottom">
          <section className="library-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">{t('radarEyebrow')}</span>
                <h2>{t('radarTitle')}</h2>
              </div>
              <Link to="/games" className="text-link">
                {t('seeLibrary')} <Icon name="arrow" />
              </Link>
            </div>
            <div id="home-ranking" className="game-grid">
              {!data ? (
                <GameCardsSkeleton />
              ) : data.ranking.length ? (
                data.ranking
                  .slice(0, 3)
                  .map((r, i) => <RadarCard key={r.game} item={r} index={i} />)
              ) : (
                <EmptyState
                  className="empty-panel"
                  icon="gamepad"
                  title={t('radarEmptyTitle')}
                  action={
                    <Link className="button ghost sm" to="/guides">
                      <Icon name="search" /> {t('findGame')}
                    </Link>
                  }
                >
                  {t('radarEmpty')}
                </EmptyState>
              )}
            </div>
          </section>
          <div className="card annual-goal" id="home-goal">
            {data ? <AnnualGoal goals={data.goals} /> : <AnnualGoalSkeleton />}
          </div>
        </div>
        <section className="activity-section">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('tipsEyebrow')}</span>
              <h2>{t('tipsTitle')}</h2>
            </div>
            <Link to="/history" className="text-link">
              {t('seeHistory')} <Icon name="arrow" />
            </Link>
          </div>
          <div id="home-tips" className="activity-grid">
            {!tips ? (
              repeat(3, () => <TipSkeleton compact />)
            ) : tips.length ? (
              tips.map((tip, i) => <TipItem key={tip.id ?? i} tip={tip} compact />)
            ) : (
              <EmptyState className="empty-panel" icon="nexo" title={t('tipsEmptyTitle')}>
                {t('tipsEmpty')}
              </EmptyState>
            )}
          </div>
        </section>
        <div className="home-community">{community}</div>
        {/* Invites come and go: an empty box takes no room. */}
        <div className="home-invites">
          {data && <PushInvite variant="card" />}
          {data && <SkinsInvite />}
        </div>
        <div className="home-releases">{releases}</div>
      </div>
    </Page>
  )
}
