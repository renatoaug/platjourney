import type { Meta, StoryObj } from '@storybook/react-vite'
import { MockAppState, SAMPLE_ME } from '../app/app-state'
import { Language } from '../i18n/i18n'
import type { PluginPage } from '../plugins'
import { AccountMenu } from './account-menu'

// Two pages a plugin could add to the menu, listed before the settings.
const pluginPages: PluginPage[] = [
  {
    path: '/plugin-one',
    label: { [Language.PtBR]: 'Página de um plugin', [Language.En]: 'A plugin page' },
    icon: 'bolt',
    component: () => null,
  },
  {
    path: '/plugin-two',
    label: { [Language.PtBR]: 'Outra página', [Language.En]: 'Another page' },
    icon: 'target',
    component: () => null,
  },
]

const meta = {
  title: 'Components/AccountMenu',
  component: AccountMenu,
  args: { onLogout: () => new Promise(() => {}), pages: [] },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 24, minHeight: 420 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AccountMenu>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = { args: { initiallyOpen: true } }
export const WithPluginPages: Story = { args: { initiallyOpen: true, pages: pluginPages } }
export const Demo: Story = {
  args: { initiallyOpen: true },
  decorators: [
    (Story) => (
      <MockAppState value={{ me: { ...SAMPLE_ME, demo: true } }}>
        <Story />
      </MockAppState>
    ),
  ],
}
export const Failed: Story = {
  args: { initiallyOpen: true, onLogout: () => Promise.reject(new Error('offline')) },
}
