/** Notices as push notifications on this device (Web Push): what the device can do, and turning it
 * on and off. The service worker in public/sw.js shows each notice. */

import { api, del } from './api'
import { installed, phonePlatform } from './install'
import { isNative } from './native'
import { disableNativePush, enableNativePush, isNativePush, nativePushState } from './native-push'

/**
 * - `unsupported`: this browser has no push
 * - `install`: an iPhone browser tab; push needs PlatJourney on the home screen first
 * - `native`: the native app, which has no push yet
 * - `denied`: the player blocked notifications for the site in the browser
 * - `off` / `on`: whether this device receives the notices
 */
export type PushState = 'unsupported' | 'install' | 'native' | 'denied' | 'off' | 'on'

const WORKER = '/sw.js'

function support(): PushState | null {
  if (isNative() && !isNativePush()) return 'native'
  const capable =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  if (!capable) return phonePlatform() === 'ios' && !installed() ? 'install' : 'unsupported'
  return null
}

async function subscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration(WORKER)
  return (await reg?.pushManager.getSubscription()) ?? null
}

// The server stores a device as its endpoint and keys, exactly what toJSON() gives.
// Saved with whether this is a phone: there, the native app's notices take over when it has them on.
const save = (sub: PushSubscription) =>
  api('/api/push/subscription', { ...sub.toJSON(), phone: phonePlatform() !== null })

/** Where this device stands. A device already on is saved again, in case the server dropped it. */
export async function pushState(): Promise<PushState> {
  if (isNativePush()) return nativePushState()
  const limit = support()
  if (limit) return limit
  if (Notification.permission === 'denied') return 'denied'
  const sub = await subscription().catch(() => null)
  if (!sub || Notification.permission !== 'granted') return 'off'
  await save(sub).catch(() => {})
  return 'on'
}

// The VAPID key travels base64url; the browser wants its bytes.
function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

/** Asks the browser's permission, subscribes this device and tells the server. */
export async function enablePush(key: string): Promise<PushState> {
  if (isNativePush()) return enableNativePush()
  const limit = support()
  if (limit) return limit
  if ((await Notification.requestPermission()) !== 'granted')
    return Notification.permission === 'denied' ? 'denied' : 'off'
  const reg = await navigator.serviceWorker.register(WORKER)
  await navigator.serviceWorker.ready
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(key),
    }))
  await save(sub)
  return 'on'
}

/** Stops the notices on this device, here and on the server. */
export async function disablePush(): Promise<PushState> {
  if (isNativePush()) return disableNativePush()
  const sub = await subscription()
  if (sub) {
    await del('/api/push/subscription', { endpoint: sub.endpoint })
    await sub.unsubscribe()
  }
  return 'off'
}

/** The page event an invitation to turn notices on sends with what the player did, for whoever
 * counts it (a plugin): where it was asked (the first-launch sheet, the sheet again over a missed
 * trophy, the Home card, the bell's line) and how it ended. The permission dialog's answer is the state it left. */
export const PUSH_INVITE_EVENT = 'push:invite'
export type PushInviteWhere = 'ask' | 'again' | 'card' | 'row'
export type PushInviteResult = PushState | 'later' | 'failed'
export interface PushInviteDetail {
  where: PushInviteWhere
  result: PushInviteResult
}

export function reportPushInvite(where: PushInviteWhere, result: PushInviteResult): void {
  document.dispatchEvent(
    new CustomEvent<PushInviteDetail>(PUSH_INVITE_EVENT, { detail: { where, result } }),
  )
}

/** On opening, a browser that already has notices on tells the server again what it is, so a
 * device saved before it said whether it is a phone gets that now. Quiet when anything fails. */
export async function refreshPush(): Promise<void> {
  if (isNative() || support() || Notification.permission !== 'granted') return
  const sub = await subscription().catch(() => null)
  if (sub) await save(sub).catch(() => {})
}
