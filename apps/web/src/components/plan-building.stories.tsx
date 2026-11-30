import type { Meta, StoryObj } from '@storybook/react-vite'
import { PlanBuilding } from './plan-building'

const meta: Meta = { title: 'Game/PlanBuilding' }
export default meta
type Story = StoryObj

const icon = (id: string) =>
  `https://image.api.playstation.com/trophy/np/NPWR17130_00_002D14DB28AA079AB444D1AA3527D40F8F780DBAEE/${id}.PNG`

const trophies = [
  { iconUrl: icon('F14D5D4E9ABB8082E3FDFC5FA320CE30D1C19EE7'), type: 'bronze' },
  { iconUrl: icon('5D72243529C85C66730543D6120928F7D681D55C'), type: 'bronze' },
  { iconUrl: icon('34A9ABC7CDAFC61FD986854068294A3905485B79'), type: 'gold' },
  { type: 'silver' },
]

/** Building a 1-hour route: the game's trophies on the scanner. */
export const Building: Story = { render: () => <PlanBuilding minutes={60} trophies={trophies} /> }

/** Without the game's trophies (or their art): the tiers' medals on the reel. */
export const WithoutTrophies: Story = { render: () => <PlanBuilding minutes={120} /> }
