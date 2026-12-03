import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MockAppState, SAMPLE_ME } from '../../src/app/app-state'
import { AppWelcome, appWelcomeDue, PwaLeave, phoneSurface } from '../../src/components/app-move'
import * as install from '../../src/lib/install'
import * as native from '../../src/lib/native'
import type { Me } from '../../src/lib/types'

const WELCOMED = 'platjourney:app-welcome'
afterEach(() => {
  cleanup()
  mock.restore()
  localStorage.removeItem(WELCOMED)
})

function surface(where: 'app' | 'pwa' | null) {
  spyOn(native, 'isNative').mockReturnValue(where === 'app')
  spyOn(install, 'installed').mockReturnValue(where === 'pwa')
  spyOn(install, 'phonePlatform').mockReturnValue(where ? 'android' : null)
}
const player: Me = { ...SAMPLE_ME, onboarded: true }
const show = (node: React.ReactNode, me: Me) =>
  render(<MockAppState value={{ me }}>{node}</MockAppState>)

test('where the page runs: the native app, the web app on a phone home screen, or neither', () => {
  surface('app')
  expect(phoneSurface()).toBe('app')
  mock.restore()
  surface('pwa')
  expect(phoneSurface()).toBe('pwa')
  mock.restore()
  surface(null)
  expect(phoneSurface()).toBeNull()
})

test('the web app on the home screen says its icon can go, once the player has the app', () => {
  surface('pwa')
  show(<PwaLeave />, { ...player, hasApp: true })
  expect(screen.getByText('Agora você tem o app do PlatJourney')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
  expect(screen.queryByText('Agora você tem o app do PlatJourney')).toBeNull()
  cleanup()
  show(<PwaLeave />, { ...player, hasApp: false })
  expect(screen.queryByText('Agora você tem o app do PlatJourney')).toBeNull()
})

test('the native app welcomes a player who used the web app, once per device', () => {
  surface('app')
  const me = { ...player, hadPwa: true }
  expect(appWelcomeDue(me)).toBe(true)
  show(<AppWelcome />, me)
  fireEvent.click(screen.getByRole('button', { name: /Entendi/ }))
  expect(localStorage.getItem(WELCOMED)).toBe('1')
  expect(appWelcomeDue(me)).toBe(false)
  cleanup()
  show(<AppWelcome />, me)
  expect(screen.queryByText('Bem-vindo ao app do PlatJourney')).toBeNull()
})

test('no welcome for a player who never used the web app, nor for a new player', () => {
  surface('app')
  expect(appWelcomeDue({ ...player, hadPwa: false })).toBe(false)
  expect(appWelcomeDue({ ...player, hadPwa: true, onboarded: false })).toBe(false)
  show(<AppWelcome />, { ...player, hadPwa: false })
  expect(screen.queryByText('Bem-vindo ao app do PlatJourney')).toBeNull()
})
