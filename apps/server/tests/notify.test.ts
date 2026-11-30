import './env.ts'
import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { deliver, plainText, reachable } from '../src/notify.ts'
import * as push from '../src/push.ts'
import * as activity from '../src/repository/activity.ts'
import * as nativePush from '../src/repository/native-push.ts'
import * as subscriptions from '../src/repository/push-subscription.ts'
import * as telegram from '../src/telegram.ts'
import { makeUser } from './fixtures.ts'

let send: ReturnType<typeof spyOn<typeof telegram, 'sendMessage'>>
let pushed: ReturnType<typeof spyOn<typeof push, 'pushTo'>>

beforeEach(() => {
  spyOn(activity, 'deliveredTip').mockResolvedValue(undefined)
  send = spyOn(telegram, 'sendMessage').mockResolvedValue()
  pushed = spyOn(push, 'pushTo').mockResolvedValue(1)
  spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => mock.restore())

test('markdown becomes plain text for a notification', () => {
  expect(
    plainText('🏆 **Troféu**\n\n- **A**: dica com `code` e [link](https://x.y)\n\n\n\n# Fim'),
  ).toBe('🏆 Troféu\n\n• A: dica com code e link\n\nFim')
})

test('a notice goes to push only: never to Telegram, even with the chat linked', async () => {
  const user = makeUser({ telegram_chat_id: '42' })
  await deliver(user, '**Oi**')
  expect(send).not.toHaveBeenCalled()
  expect(pushed).toHaveBeenCalledWith(user, { title: 'Nexo', body: 'Oi', url: '/history' })
})

test('a linked Telegram chat alone does not make a player reachable', async () => {
  spyOn(nativePush, 'nativeDevices').mockResolvedValue([])
  spyOn(subscriptions, 'pushSubscriptions').mockResolvedValue([])
  expect(await reachable(makeUser({ telegram_chat_id: '42' }))).toBe(false)
})

test('a long notice is cut for push, and a failing push does not stop the sweep', async () => {
  pushed.mockRejectedValue(new Error('down'))
  await deliver(makeUser({ telegram_chat_id: '42' }), 'x'.repeat(2000))
  const body = (pushed.mock.calls[0][1] as push.PushMessage).body
  expect(body.length).toBe(900)
  expect(body.endsWith('…')).toBe(true)
})

test('a saved notice opens its exact tip rather than the first page of history', async () => {
  spyOn(activity, 'deliveredTip').mockResolvedValue('tip:old_notice')
  const user = makeUser()
  await deliver(user, 'Before the next chapter')
  expect(activity.deliveredTip).toHaveBeenCalledWith(user.id, 'Before the next chapter')
  expect(pushed.mock.calls[0][1].url).toBe('/history?tip=tip%3Aold_notice')
})
