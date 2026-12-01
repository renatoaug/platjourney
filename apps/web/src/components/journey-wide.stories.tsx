import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { campaignGame } from '../fixtures/campaign'
import { Language } from '../i18n/i18n'
import type { CurrentGame } from '../lib/types'
import type { GameView } from './game-overview'
import { Guide } from './guide'
import { JourneyCampaign } from './journey-campaign'
import { JourneyWide, JourneyWideSkeleton } from './journey-wide'
import { TrophyList } from './trophy-list'

const meta: Meta<typeof JourneyWide> = {
  title: 'Components/JourneyWide',
  component: JourneyWide,
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof meta>

function Wide({ game = campaignGame }: { game?: CurrentGame }) {
  const [tab, onTab] = useState<GameView>('journey')
  return (
    <JourneyWide
      game={game}
      trophies={game.trophies}
      progress={game.progress}
      tab={tab}
      onTab={onTab}
      hasMap={false}
    >
      {tab === 'trophies' ? (
        <TrophyList trophies={game.trophies} np={game.np} guide={game.guide} />
      ) : tab === 'guide' ? (
        <Guide game={game} />
      ) : (
        <JourneyCampaign game={game} />
      )}
    </JourneyWide>
  )
}

export const InProgress: Story = { render: () => <Wide /> }
export const WithoutPlaces: Story = {
  render: () => (
    <Wide
      game={{
        ...campaignGame,
        guide: campaignGame.guide && { ...campaignGame.guide, storyline: null, trophyPlaces: [] },
      }}
    />
  ),
}
export const WithoutGuide: Story = {
  render: () => <Wide game={{ ...campaignGame, guide: null, focus: null, queued: true }} />,
}
export const Completed: Story = {
  render: () => (
    <Wide
      game={{
        ...campaignGame,
        progress: 100,
        trophies: campaignGame.trophies.map((t) => ({ ...t, earned: true })),
      }}
    />
  ),
}
export const UnknownPosition: Story = {
  render: () => (
    <Wide
      game={{
        ...campaignGame,
        progress: 0,
        trophies: campaignGame.trophies.map((t) => ({ ...t, earned: false, progressValue: null })),
      }}
    />
  ),
}
export const Empty: Story = {
  render: () => <Wide game={{ ...campaignGame, trophies: [], focus: null, progress: 0 }} />,
}
export const NoArtwork: Story = {
  render: () => (
    <Wide
      game={{
        ...campaignGame,
        icon: undefined,
        game: { ...campaignGame.game, art_url: undefined, screenshot_ids: [] },
        trophies: campaignGame.trophies.map((t) => ({ ...t, iconUrl: undefined })),
      }}
    />
  ),
}
export const Loading: Story = {
  render: () => (
    <div style={{ paddingInline: 40 }}>
      <JourneyWideSkeleton />
    </div>
  ),
}
export const English: Story = { ...InProgress, globals: { locale: Language.En } }
