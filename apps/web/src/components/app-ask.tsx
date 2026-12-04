/** In a phone's browser, or PlatJourney installed from it: a bar over the bottom of the screen
 * pointing to the native app, on the App Store or Google Play. It looks like the notices bar and
 * comes, like it, right after the sign-in and the introduction; after a "not now", once a week,
 * four times at most, and never again once the player tapped to get the app. The App Store has the
 * app in Brazil only, so an iPhone sees it in Portuguese only. */
import { useEffect, useState } from 'react'
import { useApp } from '../app/app-state'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { getLocale } from '../i18n/locale'
import { installed, type PhonePlatform, phonePlatform } from '../lib/install'
import { isNative } from '../lib/native'
import { Icon } from '../ui/icon'
import { usePushAsking } from './push-ask'
import './push-ask.css'

const messages = defineMessages({
  [Language.PtBR]: {
    label: 'App do PlatJourney',
    title: 'Baixe o app',
    get: 'Baixar',
    later: 'Agora não',
  },
  [Language.En]: {
    label: 'PlatJourney app',
    title: 'Get the app',
    get: 'Get it',
    later: 'Not now',
  },
})

/** What this device remembers: how many times it was asked and when last, and whether the player
 * went to get the app. */
export interface AppAsked {
  count: number
  at: number
  got: boolean
}

const KEY = 'platjourney:app-ask'
const MAX_APP_ASKS = 4
export const APP_ASK_AGAIN_MS = 7 * 86_400_000

function read(): AppAsked | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as AppAsked) : { count: 0, at: 0, got: false }
  } catch {
    // Without storage the device cannot remember an answer: never ask rather than ask every time.
    return null
  }
}

function write(asked: AppAsked) {
  try {
    localStorage.setItem(KEY, JSON.stringify(asked))
  } catch {}
}

/** Whether to show the bar now: a phone's browser with a store that has the app, not taken yet,
 * fewer than four times and a week since the last. */
export function appAskDue(
  asked: AppAsked | null,
  platform: PhonePlatform,
  locale: string,
  now = Date.now(),
): boolean {
  if (!asked || !platform || asked.got) return false
  if (platform === 'ios' && locale !== Language.PtBR) return false
  return asked.count < MAX_APP_ASKS && now - asked.at >= APP_ASK_AGAIN_MS
}

/** Mounted in the shell: decides whether this phone's browser gets the bar now. */
export function AppAsk() {
  const { me, data } = useApp()
  const pushAsking = usePushAsking()
  const [open, setOpen] = useState(false)
  const platform = isNative() ? null : phonePlatform()
  // The store page comes from the instance's settings: without one for this phone, no bar.
  const store = platform ? me.appLinks?.[platform] : null
  // After the account's first data and after the introduction, for a player of their own.
  // In the installed web app of a player who has the native app, the note to remove it shows instead.
  const ready =
    !!data &&
    !me.demo &&
    !me.visitor &&
    me.onboarded === true &&
    !!platform &&
    !!store &&
    !(installed() && me.hasApp)
  // biome-ignore lint/correctness/useExhaustiveDependencies: decided once per page load, when ready
  useEffect(() => {
    if (ready && appAskDue(read(), platform, getLocale())) setOpen(true)
  }, [ready])
  if (!open || pushAsking || !store) return null
  const answer = (got: boolean) => {
    const asked = read()
    if (asked) write({ ...asked, count: asked.count + 1, at: Date.now(), got: asked.got || got })
    setOpen(false)
  }
  return <AppAskView store={store} onGet={() => answer(true)} onLater={() => answer(false)} />
}

export function AppAskView({
  store,
  onGet,
  onLater,
}: {
  /** The app's page on the store of this phone. */
  store: string
  onGet: () => void
  onLater: () => void
}) {
  const t = useMessages(messages)
  return (
    <>
      <div className="push-ask-scrim" aria-hidden="true" />
      <section className="push-ask" aria-label={t('label')}>
        <button type="button" className="push-ask-close" aria-label={t('later')} onClick={onLater}>
          <Icon name="close" />
        </button>
        <img className="app-ask-icon" src="/icon-192.png" alt="" width="44" height="44" />
        <b className="app-ask-title">{t('title')}</b>
        <a
          className="button sm push-ask-enable"
          href={store}
          target="_blank"
          rel="noopener"
          onClick={onGet}
        >
          {t('get')}
        </a>
      </section>
    </>
  )
}
