import type { Meta, StoryObj } from '@storybook/react-vite'
import { routeGame } from '../fixtures/route'
import type { Trophy } from '../lib/types'
import { RoadmapChapters, RoadmapFocus } from './trophy-roadmap'

// A made-up route: synthetic trophies and guide, never a player's account.
const game = routeGame(['Primeiro Passo'])
const trophy = (name: string) => game.trophies.find((t) => t.name === name) as Trophy

const meta: Meta<typeof RoadmapFocus> = {
  title: 'Components/RoadmapFocus',
  component: RoadmapFocus,
  args: { game, selected: trophy('Mira Certeira'), target: trophy('Mira Certeira') },
}
export default meta
type Story = StoryObj<typeof meta>

/** The suggested trophy, with the guide's own tip for it. */
export const Suggested: Story = {}

/** A trophy that can be lost: the warning under its advice. */
export const WithWarning: Story = {
  args: { selected: trophy('Piedade'), target: undefined },
}

/** A trophy the guide does not explain: its description and the ready questions for Nexo. */
export const NoAdvice: Story = {
  args: { selected: trophy('Só a Descrição'), target: undefined },
}

/** An earned trophy: its state and what it asked, with nothing left to lose. */
export const Earned: Story = {
  args: { selected: trophy('Primeiro Passo'), target: undefined },
}

/** A hidden trophy still to get, on its own, keeps its name and advice to itself. */
export const Hidden: Story = {
  args: { selected: { ...trophy('Perito'), hidden: true }, target: undefined },
}

/** Every stretch of the game, the one the player reached open. */
export const Chapters: Story = {
  render: () => <RoadmapChapters game={game} />,
}
