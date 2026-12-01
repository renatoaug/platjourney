import type { Meta, StoryObj } from '@storybook/react-vite'
import { BUDDIES } from '../../../../shared/buddy'
import { BuddyAvatar } from './buddy-avatar'

const meta: Meta<typeof BuddyAvatar> = {
  title: 'Components/BuddyAvatar',
  component: BuddyAvatar,
}
export default meta
type Story = StoryObj<typeof BuddyAvatar>

/** Every buddy alive at once, at the chat's size: each one breathes, blinks and plays its gestures. */
export const All: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {BUDDIES.map((buddy) => (
        <BuddyAvatar key={buddy} buddy={buddy} width={72} height={72} />
      ))}
    </div>
  ),
}

/** Small, as in a message's author line. */
export const Small: Story = { args: { buddy: 'heart', width: 24, height: 24 } }

/** Nexo at the smallest chat size and the larger home/empty-state size. */
export const NexoSmall: Story = { args: { buddy: 'nexo', width: 32, height: 32 } }
export const NexoLarge: Story = { args: { buddy: 'nexo', width: 128, height: 128 } }

/** The five drawings remain aligned; the live stories above play them with body motion. */
export const NexoFrames: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {['base', 'blink', 'look', 'a', 'b'].map((frame) => (
        <img key={frame} src={`/buddies/nexo/${frame}.webp`} alt="" width={128} height={128} />
      ))}
    </div>
  ),
}
