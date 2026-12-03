/** Where the page runs: a phone's browser, or PlatJourney installed from it (the home-screen app). */

export type PhonePlatform = 'ios' | 'android' | null

/** The phone's system, from its browser; null on a computer. */
export function phonePlatform(
  agent = navigator.userAgent,
  touch = navigator.maxTouchPoints,
): PhonePlatform {
  // iPadOS reports a Mac; its touch screen gives it away.
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && touch > 1)) return 'ios'
  if (/Android/.test(agent)) return 'android'
  return null
}

/** Whether the page already runs installed from the browser, full screen. */
export function installed(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** Where the native app is: the App Store (Brazil) and Google Play. */
export const STORE = {
  ios: 'https://apps.apple.com/br/app/id6829343019',
  android: 'https://play.google.com/store/apps/details?id=com.platjourney.app',
} as const

/** Keeps the browser's own "Install app" banner away (Chrome on Android shows it by itself for a
 * site with a manifest): a phone is pointed to the native app instead (app-ask). The manifest
 * stays, so a web app already on a home screen keeps opening full screen and getting notices. */
export function blockInstallBanner(): void {
  window.addEventListener('beforeinstallprompt', (e) => e.preventDefault())
}
