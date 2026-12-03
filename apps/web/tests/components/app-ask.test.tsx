import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  APP_ASK_AGAIN_MS,
  type AppAsked,
  AppAskView,
  appAskDue,
} from '../../src/components/app-ask'
import { Language } from '../../src/i18n/i18n'
import { STORE } from '../../src/lib/install'

afterEach(cleanup)

const DAY = 86_400_000
const now = Date.parse('2026-12-10T12:00:00Z')
const fresh = (over: Partial<AppAsked> = {}): AppAsked => ({
  count: 0,
  at: 0,
  got: false,
  ...over,
})

test('the first time right away, after the sign-in and the introduction', () => {
  expect(appAskDue(fresh(), 'android', Language.PtBR, now)).toBe(true)
})

test('after a "not now", once a week, four times at most', () => {
  const due = (over: Partial<AppAsked>) => appAskDue(fresh(over), 'android', Language.PtBR, now)
  expect(due({ count: 1, at: now - 6 * DAY })).toBe(false)
  expect(due({ count: 1, at: now - APP_ASK_AGAIN_MS })).toBe(true)
  expect(due({ count: 3, at: 0 })).toBe(true)
  expect(due({ count: 4, at: 0 })).toBe(false)
})

test('never again once the player went to get the app, nor off a phone', () => {
  expect(appAskDue(fresh({ got: true }), 'android', Language.PtBR, now)).toBe(false)
  expect(appAskDue(fresh(), null, Language.PtBR, now)).toBe(false)
  // Without storage the device cannot remember: it never asks.
  expect(appAskDue(null, 'android', Language.PtBR, now)).toBe(false)
})

test('an iPhone sees it only in Portuguese, where the App Store has the app', () => {
  expect(appAskDue(fresh(), 'ios', Language.PtBR, now)).toBe(true)
  expect(appAskDue(fresh(), 'ios', Language.En, now)).toBe(false)
  expect(appAskDue(fresh(), 'android', Language.En, now)).toBe(true)
})

test('the bar links to the store and both answers close it', () => {
  let got = 0
  let later = 0
  render(<AppAskView store={STORE.android} onGet={() => got++} onLater={() => later++} />)
  const link = screen.getByRole('link', { name: 'Baixar' })
  expect(link.getAttribute('href')).toBe(STORE.android)
  fireEvent.click(link)
  fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))
  expect([got, later]).toEqual([1, 1])
})

test("the browser's own install banner is held back", async () => {
  const { blockInstallBanner } = await import('../../src/lib/install')
  blockInstallBanner()
  const e = new Event('beforeinstallprompt', { cancelable: true })
  window.dispatchEvent(e)
  expect(e.defaultPrevented).toBe(true)
})
