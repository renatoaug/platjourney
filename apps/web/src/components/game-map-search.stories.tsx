import type { Meta, StoryObj } from '@storybook/react-vite'
import { GameMapSearch } from './game-map-search'

const meta: Meta<typeof GameMapSearch> = {
  title: 'Components/GameMapSearch',
  component: GameMapSearch,
  args: {
    query: '',
    onQuery: () => {},
    onPickCategory: () => {},
    onPickSpot: () => {},
    categories: [
      { id: 'cards', name: 'Cartas colecionáveis', icon: 'cards', total: 487 },
      { id: 'banks', name: 'Bancos', icon: 'shield', total: 22 },
    ],
    spots: [
      { id: 'b1', title: 'Fleeca – Ocean Beach', place: 'Bancos', icon: 'shield', done: false },
      { id: 'b2', title: 'Fleeca – Key Lento', place: 'Bancos', icon: 'shield', done: true },
      {
        id: 'c1',
        title: 'Bambi (Standard)',
        place: 'Cartas colecionáveis',
        icon: 'cards',
        done: false,
      },
    ],
  },
  decorators: [(Story) => <div style={{ maxWidth: 360 }}>{Story()}</div>],
}
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Matches: Story = { args: { query: 'fle' } }
export const Category: Story = { args: { query: 'ban' } }
export const Nothing: Story = { args: { query: 'xyz' } }
