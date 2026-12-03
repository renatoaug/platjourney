/** Moving from the web app on the home screen to the native app. In the installed web app of a
 * player who has the native app: a bar, every time it opens, saying its icon can go. In the native
 * app, once per device, for a player who used the installed web app: a welcome that says the same.
 * Both learn where the player has been from the account (`hasApp`, `hadPwa`), which every page
 * keeps up to date with `reportSeen`. */
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../app/app-state'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { api } from '../lib/api'
import { installed, phonePlatform } from '../lib/install'
import { isNative } from '../lib/native'
import { Icon } from '../ui/icon'
import './onboarding.css'
import './push-ask.css'

const messages = defineMessages({
  [Language.PtBR]: {
    leaveLabel: 'Você já tem o app',
    leaveTitle: 'Agora você tem o app do PlatJourney',
    leaveBody:
      'O atalho que você criou na tela inicial não é mais necessário: o app faz tudo e ainda avisa cada troféu na hora. Para remover, segure o ícone e toque em Remover.',
    close: 'Fechar',
    welcomeLabel: 'Bem-vindo ao app',
    welcomeEyebrow: 'APP DO PLATJOURNEY',
    welcomeTitle: 'Bem-vindo ao app do PlatJourney',
    welcomeBody:
      'Se você tinha o PlatJourney salvo na tela inicial pelo navegador, pode apagar aquele atalho: agora é tudo por aqui, com aviso de cada troféu.',
    ok: 'Entendi',
  },
  [Language.En]: {
    leaveLabel: 'You have the app',
    leaveTitle: 'You have the PlatJourney app now',
    leaveBody:
      'The shortcut you made on your home screen is no longer needed: the app does everything and tells you about each trophy right away. To remove it, hold the icon and tap Remove.',
    close: 'Close',
    welcomeLabel: 'Welcome to the app',
    welcomeEyebrow: 'PLATJOURNEY APP',
    welcomeTitle: 'Welcome to the PlatJourney app',
    welcomeBody:
      'If you had PlatJourney saved on your home screen from the browser, you can delete that shortcut: everything is here now, with a notice for each trophy.',
    ok: 'Got it',
  },
})

/** Where this page runs on a phone: the native app, the installed web app, or neither. */
export function phoneSurface(): 'app' | 'pwa' | null {
  if (isNative()) return 'app'
  return installed() && phonePlatform() ? 'pwa' : null
}

/** Tells the account, once per page load, that the player opened the native app or the installed
 * web app. Quiet when it fails: it only feeds the two notes below. */
export function reportSeen(): void {
  const where = phoneSurface()
  if (where) api('/api/account/seen', { where }).catch(() => {})
}

/** In the installed web app, when the player has the native app: every time it opens. */
export function PwaLeave() {
  const { me } = useApp()
  const [open, setOpen] = useState(true)
  if (!open || me.demo || me.visitor || !me.hasApp || phoneSurface() !== 'pwa') return null
  return <PwaLeaveView onClose={() => setOpen(false)} />
}

export function PwaLeaveView({ onClose }: { onClose: () => void }) {
  const t = useMessages(messages)
  return (
    <>
      <div className="push-ask-scrim" aria-hidden="true" />
      <section className="push-ask" aria-label={t('leaveLabel')}>
        <button type="button" className="push-ask-close" aria-label={t('close')} onClick={onClose}>
          <Icon name="close" />
        </button>
        <img className="app-ask-icon" src="/icon-192.png" alt="" width="40" height="40" />
        <span className="push-ask-copy">
          <b>{t('leaveTitle')}</b>
          <small>{t('leaveBody')}</small>
        </span>
      </section>
    </>
  )
}

const WELCOMED = 'platjourney:app-welcome'

/** The welcome is still to show on this device: the notices bar waits for it, so they never stack. */
export function appWelcomeDue(me: {
  demo?: boolean
  visitor?: boolean
  onboarded?: boolean
  hadPwa?: boolean
}): boolean {
  return (
    phoneSurface() === 'app' &&
    !me.demo &&
    !me.visitor &&
    me.onboarded === true &&
    !!me.hadPwa &&
    !welcomed()
  )
}

function welcomed(): boolean {
  try {
    return localStorage.getItem(WELCOMED) === '1'
  } catch {
    // Without storage the device cannot remember: never show rather than show every time.
    return true
  }
}

/** In the native app, for a player who used the installed web app: once per device. */
export function AppWelcome() {
  const { me } = useApp()
  const [open, setOpen] = useState(
    () =>
      phoneSurface() === 'app' && !me.demo && !me.visitor && me.onboarded === true && !welcomed(),
  )
  if (!open || !me.hadPwa) return null
  const close = () => {
    try {
      localStorage.setItem(WELCOMED, '1')
    } catch {}
    setOpen(false)
  }
  return <AppWelcomeView onClose={close} />
}

export function AppWelcomeView({ onClose }: { onClose: () => void }) {
  const t = useMessages(messages)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal?.()
  }, [])
  return (
    <dialog
      ref={ref}
      className="onb app-welcome"
      aria-label={t('welcomeLabel')}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="onb-grid" aria-hidden="true" />
      <div className="onb-card">
        <div className="onb-body">
          <div className="onb-copy">
            <span className="eyebrow">{t('welcomeEyebrow')}</span>
            <h2>{t('welcomeTitle')}</h2>
            <p>{t('welcomeBody')}</p>
          </div>
        </div>
        <footer className="onb-controls">
          <button type="button" className="button" onClick={onClose}>
            {t('ok')} <Icon name="arrow-right" />
          </button>
        </footer>
      </div>
    </dialog>
  )
}
