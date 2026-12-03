import type { Meta, StoryObj } from '@storybook/react-vite'
import { Language } from '../i18n/i18n'
import { STORE } from '../lib/install'
import { AppAskView } from './app-ask'

const meta: Meta = { title: 'Components/AppAsk', parameters: { layout: 'fullscreen' } }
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

// On an Android phone's browser, a later day than the first: the bar points to Google Play.
export const Story: Story = {
  render: () => (
    <>
      <Behind />
      <AppAskView store={STORE.android} onGet={() => {}} onLater={() => {}} />
    </>
  ),
}

// On an iPhone, the App Store.
export const IPhone: Story = {
  render: () => (
    <>
      <Behind />
      <AppAskView store={STORE.ios} onGet={() => {}} onLater={() => {}} />
    </>
  ),
}

export const English: Story = { ...Story, globals: { locale: Language.En } }
