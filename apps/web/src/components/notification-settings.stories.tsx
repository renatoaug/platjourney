import type { Meta, StoryObj } from '@storybook/react-vite'
import { NotificationSettingsView } from './notification-settings'

const meta: Meta<typeof NotificationSettingsView> = {
  title: 'Components/Notification settings',
  component: NotificationSettingsView,
  args: {
    push: 'off',
    pushAvailable: true,
    busy: false,
    onPush: () => {},
    onRetry: () => {},
    onTest: () => {},
  },
}
export default meta
type Story = StoryObj<typeof NotificationSettingsView>

/** Push off on this device. */
export const Off: Story = {}

/** Push on: the test button shows. */
export const On: Story = { args: { push: 'on' } }

/** Reading the device's state. */
export const Loading: Story = { args: { push: 'loading' } }

/** An iPhone browser tab: push needs the home screen first. */
export const NeedsInstall: Story = { args: { push: 'install' } }

/** The player blocked notifications for the site. */
export const Denied: Story = { args: { push: 'denied' } }

/** An older native build without the push plugin (or Android). */
export const NativeApp: Story = { args: { push: 'native' } }

/** The instance has push off: only the lead and the history are left. */
export const PushOff: Story = { args: { pushAvailable: false } }

/** The shared demo: nothing changes. */
export const Demo: Story = { args: { demo: true } }

/** Revocation or status lookup failed: retry without claiming notifications are off. */
export const Unconfirmed: Story = { args: { push: 'error' } }
