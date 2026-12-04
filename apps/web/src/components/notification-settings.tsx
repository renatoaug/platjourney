/** Where Nexo's notices reach the player: push on this device (the apps and the browser). The
 * history keeps every notice either way. Telegram is only for talking to Nexo: no notice goes there. */
import { useEffect, useState } from 'react'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { ApiError, api } from '../lib/api'
import { isNativePush, nativePushAvailable } from '../lib/native-push'
import { disablePush, enablePush, type PushState, pushState } from '../lib/push'
import type { Me } from '../lib/types'
import { SettingTitle } from '../ui/setting-title'
import { Sk } from '../ui/skeleton'
import { toast } from '../ui/toast'
import { useDemoLock } from './demo'
import './account.css'
import './notification-settings.css'

const messages = defineMessages({
  [Language.PtBR]: {
    title: 'Notificações',
    lead: 'Os avisos do Nexo chegam como notificação no app e no navegador. Todos ficam no histórico, de qualquer jeito.',
    device: 'Neste aparelho',
    deviceHint: {
      error:
        'Não foi possível confirmar as notificações. Os avisos ainda podem chegar. Tente novamente.',
      on: 'Os avisos chegam como notificação, mesmo com o PlatJourney fechado.',
      off: 'Ligue para receber os avisos como notificação, mesmo com o PlatJourney fechado.',
      denied:
        'As notificações do PlatJourney estão bloqueadas neste aparelho. Libere nas configurações de notificações e volte aqui.',
      install: 'No iPhone, as notificações chegam pelo app do PlatJourney, na App Store.',
      native: 'O app ainda não recebe notificações. Use o PlatJourney no navegador.',
      unsupported: 'Este navegador não recebe notificações.',
    },
    getApp: 'Baixar o app',
    retry: 'Tentar novamente',
    test: 'Enviar um teste',
    testSent: 'Notificação de teste enviada',
    testNone: 'O serviço de notificações não aceitou nenhum envio. Tente novamente.',
    testFailed: 'Não foi possível enviar o teste. Tente novamente.',
    on: 'Notificações ligadas neste aparelho.',
    off: 'Notificações desligadas neste aparelho.',
    notAllowed:
      'As notificações não foram liberadas. Permita para o PlatJourney no aviso ou nas configurações do aparelho.',
    failed: 'Não conseguimos mudar agora. Tente de novo.',
  },
  [Language.En]: {
    title: 'Notifications',
    lead: "Nexo's notices arrive as notifications in the app and the browser. They all stay in the history either way.",
    device: 'On this device',
    deviceHint: {
      error: 'Notification status could not be confirmed. Notices may still arrive. Try again.',
      on: 'Notices arrive as notifications, even with PlatJourney closed.',
      off: 'Turn on to get notices as notifications, even with PlatJourney closed.',
      denied:
        "PlatJourney's notifications are blocked on this device. Allow them in notification settings and come back.",
      install: 'On iPhone, notifications come through the PlatJourney app, on the App Store.',
      native: "The app doesn't get notifications yet. Use PlatJourney in the browser.",
      unsupported: "This browser doesn't get notifications.",
    },
    getApp: 'Get the app',
    retry: 'Try again',
    test: 'Send a test',
    testSent: 'Test notification sent',
    testNone: 'The notification service accepted no sends. Try again.',
    testFailed: 'The test could not be sent. Try again.',
    on: 'Notifications on for this device.',
    off: 'Notifications off for this device.',
    notAllowed:
      'Notifications were not allowed. Allow them for PlatJourney in the prompt or device settings.',
    failed: "We couldn't change it now. Try again.",
  },
})

const handled = (e: unknown) => e instanceof ApiError && e.handled

interface ViewProps {
  push: PushState | 'loading' | 'error'
  /** The instance sends push at all; without it the device row is left out. */
  pushAvailable: boolean
  busy: boolean
  demo?: boolean
  /** The app's App Store page, from the instance's settings; without it there is no link. */
  appStore?: string | null
  onPush: (on: boolean) => void
  onRetry: () => void
  onTest: () => void
}

/** The card itself, from plain props, so its stories need no browser push or network. */
export function NotificationSettingsView({
  push,
  pushAvailable,
  busy,
  demo,
  appStore,
  onPush,
  onRetry,
  onTest,
}: ViewProps) {
  const t = useMessages(messages)
  const locked = useDemoLock(demo)
  const switchable = push === 'on' || push === 'off'
  // What the device row says: how it is set, or why it cannot be (the demo, a blocked browser).
  const deviceHint = switchable ? t(`deviceHint.${push}`) : null
  const deviceNote = locked ?? (switchable || push === 'loading' ? null : t(`deviceHint.${push}`))
  return (
    <div className="card settings-list" id="notifications-card">
      <h2>{t('title')}</h2>
      <p className="muted settings-lead">{t('lead')}</p>
      <div className="setting-group">
        {pushAvailable && (
          <div className="setting-row">
            <SettingTitle
              title={t('device')}
              htmlFor="pref-push"
              hint={deviceHint}
              note={deviceNote}
              action={
                push === 'on' ? (
                  <button
                    type="button"
                    className="text-link setting-action"
                    id="push-test"
                    disabled={busy}
                    onClick={onTest}
                  >
                    {t('test')}
                  </button>
                ) : push === 'install' && appStore ? (
                  <a className="text-link setting-action" id="push-get-app" href={appStore}>
                    {t('getApp')}
                  </a>
                ) : null
              }
            />
            <input
              type="checkbox"
              role="switch"
              className="switch"
              id="pref-push"
              checked={push === 'on'}
              aria-checked={push === 'on'}
              disabled={busy || demo || !switchable}
              onChange={(e) => onPush(e.target.checked)}
            />
          </div>
        )}
        {pushAvailable && push === 'error' && (
          <p className="push-test">
            <button type="button" className="text-link" disabled={busy} onClick={onRetry}>
              {t('retry')}
            </button>
          </p>
        )}
      </div>
    </div>
  )
}

/** The card while the account loads: the lead and the two switches. */
export function NotificationSettingsSkeleton() {
  const t = useMessages(messages)
  return (
    <div className="card">
      <h2>{t('title')}</h2>
      <Sk w="90%" h={12} />
      {[0, 1].map((i) => (
        <div className="setting-row static" key={i}>
          <span className="setting-text grow">
            <Sk w="40%" h={13} />
            <Sk w="80%" h={10} />
          </span>
          <Sk w="40px" h={22} style={{ borderRadius: 'var(--radius-pill)' }} />
        </div>
      ))}
    </div>
  )
}

export function NotificationSettings({ user }: { user: Me }) {
  const t = useMessages(messages)
  const [push, setPush] = useState<PushState | 'loading' | 'error'>('loading')
  const [busy, setBusy] = useState(false)
  const pushAvailable = isNativePush() ? nativePushAvailable(user) : !!user.pushKey
  useEffect(() => {
    if (!pushAvailable) return
    let live = true
    pushState()
      .then((state) => live && setPush(state))
      .catch(() => live && setPush('error'))
    return () => {
      live = false
    }
  }, [pushAvailable])

  const run = async (work: () => Promise<void>, failure = t('failed')) => {
    setBusy(true)
    try {
      await work()
    } catch (e) {
      if (!handled(e)) toast(failure)
    }
    setBusy(false)
  }
  const changePush = (on: boolean) =>
    run(async () => {
      const state = await (on ? enablePush(user.pushKey ?? '') : disablePush()).catch((error) => {
        if (isNativePush()) setPush('error')
        throw error
      })
      setPush(state)
      // Turning on can end without a subscription: the browser blocked or the player dismissed it.
      if (!on) toast(t('off'), 'success')
      else if (state === 'on') toast(t('on'), 'success')
      else toast(t('notAllowed'), 'info')
    })
  const test = () =>
    run(async () => {
      const { sent } = await api<{ sent: number }>('/api/push/test', {})
      // The response counts provider acceptance across devices, never device receipt.
      toast(sent ? t('testSent') : t('testNone'), sent ? 'success' : 'info')
    }, t('testFailed'))

  return (
    <NotificationSettingsView
      push={push}
      pushAvailable={pushAvailable}
      busy={busy}
      demo={user.demo}
      appStore={user.appLinks?.ios}
      onPush={changePush}
      onRetry={() => run(async () => setPush(await pushState()))}
      onTest={test}
    />
  )
}
