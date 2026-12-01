import type { Meta, StoryObj } from '@storybook/react-vite'
import { campaignGame } from '../fixtures/campaign'
import { JourneyCampaign } from './journey-campaign'

const meta: Meta<typeof JourneyCampaign> = {
  title: 'Components/JourneyCampaign',
  component: JourneyCampaign,
  args: { game: campaignGame },
}
export default meta
type Story = StoryObj<typeof meta>
export const Campaign: Story = {}
export const Completed: Story = {
  args: {
    game: { ...campaignGame, trophies: campaignGame.trophies.map((t) => ({ ...t, earned: true })) },
  },
}
export const WithoutPlaces: Story = {
  args: {
    game: {
      ...campaignGame,
      guide: campaignGame.guide && { ...campaignGame.guide, trophyPlaces: [] },
    },
  },
}
export const UnknownCounters: Story = {
  args: {
    game: {
      ...campaignGame,
      trophies: campaignGame.trophies.map((t) => ({ ...t, progressValue: null })),
    },
  },
}
