import type { Meta, StoryObj } from '@storybook/react-vite'
import { Language } from '../i18n/i18n'
import { AppWelcomeView, PwaLeaveView } from './app-move'

const meta: Meta = { title: 'Components/AppMove', parameters: { layout: 'fullscreen' } }
export default meta
type Story = StoryObj

// A screen behind the bar, which stays usable under it.
const Behind = () => (
  <div style={{ padding: 24, display: 'grid', gap: 16 }}>
    {['Grand Theft Auto VI', 'Black Myth: Wukong', 'ELDEN RING'].map((name) => (
      <section key={name} className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: 0 }}>{name}</h2>
        <p>Próximo troféu e o que fazer agora.</p>
      </section>
    ))}
  </div>
)

// The web app on the home screen of a player who has the native app.
export const PwaLeave: Story = {
  render: () => (
    <>
      <Behind />
      <PwaLeaveView onClose={() => {}} />
    </>
  ),
}

// The native app's first opening, for a player who used the web app on the home screen.
export const AppWelcome: Story = { render: () => <AppWelcomeView onClose={() => {}} /> }

export const English: Story = { ...PwaLeave, globals: { locale: Language.En } }
