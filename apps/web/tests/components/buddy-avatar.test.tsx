import { afterEach, expect, jest, mock, spyOn, test } from 'bun:test'
import { act, render } from '@testing-library/react'
import { BuddyAvatar } from '../../src/components/buddy-avatar'
import { defineMessages, Language, useMessages } from '../../src/i18n/i18n'
import { setBuddy } from '../../src/lib/buddy'

afterEach(() => {
  act(() => setBuddy(undefined, null))
  jest.useRealTimers()
  mock.restore()
})

const messages = defineMessages({
  [Language.PtBR]: { ask: 'Pergunte ao Nexo' },
  [Language.En]: { ask: 'Ask Nexo' },
})
function Ask() {
  const t = useMessages(messages)
  return <p>{t('ask')}</p>
}

test('Nexo uses the shared animation until the player picks another buddy', () => {
  const { container } = render(<BuddyAvatar className="nexo-avatar" />)
  expect(container.querySelector('img')?.getAttribute('src')).toStartWith('/buddies/nexo/')
  expect(container.querySelector('img')?.className).toBe('buddy-avatar nexo-avatar')
  act(() => setBuddy('coffee', null))
  const img = container.querySelector('img')
  expect(img?.getAttribute('src')).toStartWith('/buddies/coffee/')
  expect(img?.className).toBe('buddy-avatar nexo-avatar')
  expect(img?.dataset.buddyMotion).toBeDefined()
})

test('Nexo plays all five frames, waves with a wobble and cheers with a hop, then rests', () => {
  jest.useFakeTimers()
  spyOn(Math, 'random').mockReturnValue(0)
  let now = 0
  spyOn(performance, 'now').mockImplementation(() => now)
  const { container, unmount } = render(<BuddyAvatar buddy="nexo" width={32} height={32} />)
  const img = container.querySelector('img')
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/base.webp')
  expect(img?.dataset.buddyMotion).toBe('breathe')
  const advance = (ms: number) => {
    act(() => {
      now += ms
      jest.advanceTimersByTime(ms)
    })
  }
  advance(1500)
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/blink.webp')
  advance(150)
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/base.webp')
  advance(1150)
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/look.webp')
  advance(2800)
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/a.webp')
  expect(img?.dataset.buddyMotion).toBe('wobble')
  advance(2600)
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/b.webp')
  expect(img?.dataset.buddyMotion).toBe('hop')
  advance(2300)
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/base.webp')
  expect(img?.dataset.buddyMotion).toBe('breathe')
  unmount()
  expect(jest.getTimerCount()).toBe(0)
})

test.each(['nexo', 'controller'] as const)(
  '%s stays on its resting frame under reduced motion',
  (buddy) => {
    jest.useFakeTimers()
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    Object.defineProperty(media, 'matches', { value: true })
    spyOn(window, 'matchMedia').mockReturnValue(media)
    const { container, unmount } = render(<BuddyAvatar buddy={buddy} />)
    act(() => jest.advanceTimersByTime(30000))
    expect(container.querySelector('img')?.getAttribute('src')).toBe(`/buddies/${buddy}/base.webp`)
    unmount()
    expect(jest.getTimerCount()).toBe(0)
  },
)

test('turning on reduced motion stops an active gesture and restores the resting frame', () => {
  jest.useFakeTimers()
  spyOn(Math, 'random').mockReturnValue(8.3 / 10.5)
  let reduced = false
  const media = new EventTarget() as MediaQueryList
  Object.defineProperty(media, 'matches', { get: () => reduced })
  spyOn(window, 'matchMedia').mockReturnValue(media)
  const { container, unmount } = render(<BuddyAvatar buddy="nexo" />)
  const img = container.querySelector('img')
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/b.webp')
  act(() => {
    reduced = true
    media.dispatchEvent(new Event('change'))
  })
  act(() => jest.advanceTimersByTime(30000))
  expect(img?.getAttribute('src')).toBe('/buddies/nexo/base.webp')
  expect(jest.getTimerCount()).toBe(0)
  unmount()
})

test('the texts on screen take the name the player gave their buddy at once', () => {
  const { container } = render(<Ask />)
  expect(container.textContent).toBe('Pergunte ao Nexo')
  act(() => setBuddy('bomb', 'Kaboom'))
  expect(container.textContent).toBe('Pergunte ao Kaboom')
})
