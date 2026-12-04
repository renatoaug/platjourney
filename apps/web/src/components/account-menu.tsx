/** The player's photo in the top bar. A tap opens a small menu: the player's card (the way to the
 * profile, with the level's bar), the account's pages with the open one marked, and, apart, signing
 * out, which stays busy until the page reloads into the sign-in screen. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useApp } from '../app/app-state'
import { defineMessages, Language, useLocale, useMessages } from '../i18n/i18n'
import { api } from '../lib/api'
import { number } from '../lib/format'
import { menuPages, type PluginPage } from '../plugins'
import { Icon } from '../ui/icon'
import { connectAccount } from './demo'
import './account-menu.css'
import './notifications.css'

const messages = defineMessages({
  [Language.PtBR]: {
    open: 'Abrir o menu da conta',
    line: 'Nível {level} · {platinums} platinas',
    xp: 'Progresso do nível {level}: {progress}%',
    profile: 'Meu perfil',
    settings: 'Configurações',
    logout: 'Sair',
    leaveDemo: 'Sair da demo',
    leaving: 'Saindo…',
    failed: 'Não deu para sair. Tente de novo.',
  },
  [Language.En]: {
    open: 'Open the account menu',
    line: 'Level {level} · {platinums} platinums',
    xp: 'Level {level} progress: {progress}%',
    profile: 'My profile',
    settings: 'Settings',
    logout: 'Sign out',
    leaveDemo: 'Leave the demo',
    leaving: 'Signing out…',
    failed: 'Could not sign out. Try again.',
  },
})

// How long the menu takes to close (account-menu.css).
const CLOSE_MS = 140

/** Ends the session when the server confirms it, then starts over from the sign-in screen. */
export async function signOut(): Promise<void> {
  await api('/api/auth/logout', {})
  // The same page comes back without the account: what is public stays on screen.
  location.reload()
}

export function AccountMenu({
  onLogout,
  initiallyOpen = false,
  pages = menuPages(),
}: {
  onLogout?: () => Promise<void>
  initiallyOpen?: boolean
  /** The plugins' pages listed before the settings (stories pass their own). */
  pages?: PluginPage[]
}) {
  const t = useMessages(messages)
  const locale = useLocale()
  const { pathname } = useLocation()
  const { me, data } = useApp()
  const p = data?.profile
  const [state, setState] = useState<'closed' | 'open' | 'closing'>(
    initiallyOpen ? 'open' : 'closed',
  )
  const [leaving, setLeaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined)

  const close = useCallback(() => {
    setState('closing')
    clearTimeout(closing.current)
    closing.current = setTimeout(() => setState('closed'), CLOSE_MS)
  }, [])

  useEffect(() => {
    if (state !== 'open') return
    // pointerdown, not click: on iOS a tap on plain content never fires click on the document.
    const outside = (e: Event) => {
      if (!(e.target as Element | null)?.closest?.('.account-menu')) close()
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      close()
      button.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [state, close])

  const logout = async () => {
    setLeaving(true)
    setFailed(false)
    try {
      await (onLogout ?? (me.demo ? connectAccount : signOut))()
    } catch {
      setLeaving(false)
      setFailed(true)
    }
  }

  const avatar = p?.avatarUrl
  const links = [
    ...pages.map((page) => ({ to: page.path, label: page.label[locale], icon: page.icon })),
    { to: '/settings', label: t('settings'), icon: 'settings' },
  ]
  const xp = p ? Math.round(Math.max(0, Math.min(100, p.levelProgress))) : 0
  return (
    <>
      {/* Dims and blurs the page behind the open menu, the same as the notifications panel. */}
      {state !== 'closed' && (
        <div
          className={`notif-scrim${state === 'closing' ? ' is-closing' : ''}`}
          aria-hidden="true"
        />
      )}
      <div className="account-menu">
        <button
          ref={button}
          type="button"
          className="topbar-avatar"
          aria-label={t('open')}
          aria-haspopup="menu"
          aria-expanded={state === 'open'}
          aria-controls="account-menu-panel"
          onClick={() => (state === 'open' ? close() : setState('open'))}
        >
          {avatar ? <img src={avatar} alt="" /> : <Icon name="circle" />}
        </button>
        {/* The photo stays the player's; the gear says there is a menu with the settings behind it. */}
        <span className="topbar-avatar-badge" aria-hidden="true">
          <Icon name="settings" />
        </span>
        {state !== 'closed' && (
          <div
            className={`account-menu-panel${state === 'closing' ? ' is-closing' : ''}`}
            id="account-menu-panel"
            role="menu"
          >
            {/* Who is signed in, and the way to their profile. */}
            {p && (
              <Link
                to="/profile"
                role="menuitem"
                className="account-menu-who"
                aria-label={t('profile')}
                aria-current={pathname === '/profile' ? 'page' : undefined}
                onClick={close}
              >
                {avatar ? <img src={avatar} alt="" /> : <Icon name="circle" />}
                <div>
                  <b>{p.onlineId}</b>
                  <small>
                    {t('line', { level: p.level, platinums: number(p.earned.platinum) })}
                  </small>
                  <span
                    className="account-menu-xp"
                    title={t('xp', { level: p.level, progress: xp })}
                  >
                    <i style={{ width: `${xp}%` }} />
                  </span>
                </div>
                <Icon name="chevron-right" className="account-menu-chevron" />
              </Link>
            )}
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                role="menuitem"
                className="account-menu-item"
                aria-current={pathname === l.to ? 'page' : undefined}
                onClick={close}
              >
                <Icon name={l.icon} />
                {l.label}
              </Link>
            ))}
            <hr className="account-menu-sep" />
            <button
              type="button"
              role="menuitem"
              className="account-menu-item account-menu-logout"
              onClick={logout}
              disabled={leaving}
              aria-busy={leaving}
            >
              {leaving ? (
                <span className="account-menu-spinner" aria-hidden="true" />
              ) : (
                <Icon name="arrow-right" />
              )}
              {leaving ? t('leaving') : t(me.demo ? 'leaveDemo' : 'logout')}
            </button>
            {failed && (
              <p className="account-menu-error" role="alert">
                {t('failed')}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  )
}
