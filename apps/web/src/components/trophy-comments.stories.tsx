import type { Meta, StoryObj } from '@storybook/react-vite'
import { type CommentsLoad, type TrophyCommentItem, TrophyCommentsView } from './trophy-comments'

const meta: Meta = { title: 'Game/Trophy comments' }
export default meta
type Story = StoryObj

const comments: TrophyCommentItem[] = [
  {
    id: 'c2',
    text: 'Fiz pelo portão E4, o E3 estava fechado depois da missão do aeroporto.',
    at: '2026-11-28T15:20:00Z',
    author: { onlineId: 'Bilu_Hunter', avatarUrl: null },
    mine: true,
    reported: false,
  },
  {
    id: 'c1',
    text: 'Dica: salve antes de decolar. Se o avião bater na ponte, o troféu não conta.',
    at: '2026-11-27T21:05:00Z',
    author: { onlineId: 'Laisaad', avatarUrl: null },
    mine: false,
    reported: false,
  },
  {
    id: 'c0',
    text: 'Spoiler sem aviso aqui.',
    at: '2026-11-26T10:00:00Z',
    author: { onlineId: 'Trollzinho', avatarUrl: null },
    mine: false,
    reported: true,
  },
]

const view = (load: CommentsLoad, canWrite = true) => (
  <div style={{ maxWidth: 520 }}>
    <TrophyCommentsView
      load={load}
      canWrite={canWrite}
      onRetry={() => {}}
      onPost={async () => true}
      onRemove={() => {}}
      onReport={() => {}}
    />
  </div>
)

export const WithComments: Story = { render: () => view({ kind: 'ready', comments }) }
export const Empty: Story = { render: () => view({ kind: 'ready', comments: [] }) }
export const Loading: Story = { render: () => view({ kind: 'loading' }) }
export const Failed: Story = { render: () => view({ kind: 'error' }) }
/** The demo reads them and cannot write, delete or report. */
export const Demo: Story = { render: () => view({ kind: 'ready', comments }, false) }
