/** What the native app (Capacitor) adds to the web app. Its bridge exposes the native plugins on
 * `window.Capacitor`; in a browser there is no bridge and every call here does nothing. */

interface Bridge {
  isNativePlatform?: () => boolean
  getPlatform?: () => string
  Plugins?: {
    /** The Android share sheet (AppSharePlugin.java); the iOS web view has the page's own. */
    AppShare?: { share?: (o: { title: string; text: string; url: string }) => Promise<void> }
    Haptics?: { selectionChanged?: () => Promise<void> }
    SplashScreen?: { hide?: (options?: { fadeOutDuration?: number }) => Promise<void> }
    /** The app's own loading screen, drawn from the first frame (MainViewController.swift). */
    BootCover?: {
      hide?: () => Promise<void>
      remember?: (o: { buddy: string; colors?: Record<string, string> }) => Promise<void>
    }
  }
}

const bridge = (): Bridge | undefined => (window as Window & { Capacitor?: Bridge }).Capacitor

export function isNative(): boolean {
  return bridge()?.isNativePlatform?.() === true
}

/** Release the native cover after React mounts, the mascot decodes and a frame paints.
 * A failed or stalled image cannot keep the app covered; cleanup cancels StrictMode's old mount. */
export function handoffLaunchScreen(): () => void {
  if (!isNative()) return () => {}
  let cancelled = false
  let scheduled = false
  let frame = 0
  const paint = () => {
    if (cancelled || scheduled) return
    scheduled = true
    clearTimeout(timeout)
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!cancelled) hideLaunchScreen()
      })
    })
  }
  const timeout = setTimeout(paint, 1500)
  const image = document.querySelector<HTMLImageElement>('.boot-nexo')
  if (image?.decode)
    image
      .decode()
      .catch(() => {})
      .then(paint)
  else paint()
  return () => {
    cancelled = true
    clearTimeout(timeout)
    cancelAnimationFrame(frame)
  }
}

/** Which store app this is, or null in a browser. */
export function nativeStore(): 'ios' | 'android' | null {
  if (!isNative()) return null
  const platform = bridge()?.getPlatform?.()
  return platform === 'ios' || platform === 'android' ? platform : null
}

/** How a share ended: the system's share sheet opened, the link was copied for want of one, or
 * neither worked. Closing the sheet without picking anyone counts as shared. */
export type Shared = 'shared' | 'copied' | 'failed'

/** Opens the system's share sheet with a link: the page's own (a browser, the iOS app), the
 * Android app's, or, with neither, copies the link. */
export async function share(o: { title: string; text: string; url: string }): Promise<Shared> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(o)
      return 'shared'
    } catch (e) {
      if ((e as Error | null)?.name === 'AbortError') return 'shared'
    }
  }
  const sheet = bridge()?.Plugins?.AppShare?.share
  if (sheet) {
    try {
      await sheet(o)
      return 'shared'
    } catch {}
  }
  try {
    await navigator.clipboard.writeText(o.url)
    return 'copied'
  } catch {
    return 'failed'
  }
}

/** The light tick a phone gives when a choice changes (a tab, a switch). */
export function tick(): void {
  bridge()
    ?.Plugins?.Haptics?.selectionChanged?.()
    ?.catch(() => {})
}

/** Fades the native launch screen out: called once the page's own boot screen is on screen, so
 * the launch screen hands over to it with no gap. */
export function hideLaunchScreen(): void {
  bridge()
    ?.Plugins?.SplashScreen?.hide?.({ fadeOutDuration: 200 })
    ?.catch(() => {})
  bridge()
    ?.Plugins?.BootCover?.hide?.()
    ?.catch(() => {})
}

// The colors the app's own loading screen paints with, by the page's token each copies.
const BOOT_COLORS = {
  background: '--color-bg',
  accent: '--color-accent',
  border: '--color-border',
  subtle: '--color-fg-subtle',
  foreground: '--color-fg',
} as const

/** A color as the page paints it, as #rrggbb; null when it cannot be read. A token can be a mix
 * (color-mix), so it is read through an element, which the browser resolves to rgb. */
function paintedHex(token: string): string | null {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  probe.style.display = 'none'
  document.body.append(probe)
  const painted = getComputedStyle(probe).color
  probe.remove()
  const rgb = painted.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  const srgb = painted.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/)
  const parts = rgb
    ? rgb.slice(1, 4).map(Number)
    : srgb
      ? srgb.slice(1, 4).map((x) => Math.round(Number(x) * 255))
      : null
  if (!parts || parts.some((x) => !Number.isFinite(x))) return null
  return `#${parts.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('')}`
}

/** Tells the app which buddy the player picked and the colors of their skin and accent, so its own
 * loading screen shows them on the next launch, before the page loads. An app without that screen
 * ignores it; an older one reads the buddy only. */
export function rememberBuddyNatively(buddy: string): void {
  const colors = Object.fromEntries(
    Object.entries(BOOT_COLORS).flatMap(([name, token]) => {
      const hex = paintedHex(token)
      return hex ? [[name, hex]] : []
    }),
  )
  bridge()
    ?.Plugins?.BootCover?.remember?.({ buddy, colors })
    ?.catch(() => {})
}

// Choices that tick under the finger: the menu, tab bars, switches and check boxes.
const TICKS = '.nav a, .nav-sheet a, [role="tab"], input[type="checkbox"], input[type="radio"]'

/** Ticks on every tap on a choice, app-wide. Only in the native app. */
export function tickOnChoices(): void {
  if (!isNative()) return
  document.addEventListener('click', (e) => {
    if ((e.target as Element | null)?.closest?.(TICKS)) tick()
  })
}

/** How far the bottom bar's bottom edge sits below what the screen shows, in pixels. */
export function barOverflow(
  barBottom: number,
  visibleBottom: number,
  screenHeight: number,
): number {
  return Math.max(0, Math.round(barBottom - Math.min(visibleBottom, screenHeight)))
}

// How long the page stays still before the bottom bar is measured again after a scroll.
const SCROLL_SETTLE_MS = 150

/** A field the keyboard is open for. Focus alone is not enough where the visible area is known:
 * iOS can close the keyboard and leave the field focused, and a bar held down for a keyboard that
 * is gone stayed below the edge. The keyboard takes well over this much of the screen. */
const KEYBOARD_PX = 150
const typing = () => {
  if (!document.activeElement?.matches?.('input, textarea, select, [contenteditable="true"]'))
    return false
  const viewport = window.visualViewport
  return !viewport || viewport.height < window.innerHeight - KEYBOARD_PX
}

// Every so often the bar is measured again, whatever happened: an event iOS did not send (a
// keyboard closed, a rotation undone, a screen left mid-bounce) must not leave it off screen.
const RECHECK_MS = 2_000

/**
 * The iOS app's web view can lay the page out taller than the screen, which leaves the fixed bottom
 * bar below the edge with nothing to bring it back. This measures the bar and lifts it by what is
 * hidden. In portrait only, since `screen.height` does not follow the rotation. While a field has
 * the keyboard the bar stays where it is, behind the keyboard: lifting it over the keyboard left it
 * floating when iOS closed the keyboard without a last resize. When the field lets go, the bar is
 * measured again once the keyboard has gone.
 */
export function keepBottomBarOnScreen(bar: HTMLElement): () => void {
  if (!isNative()) return () => {}
  let lift = 0
  const timers: ReturnType<typeof setTimeout>[] = []
  const check = () => {
    const viewport = window.visualViewport
    // Zoomed in, the visible area is not the layout's: leave the bar as it is until it is back.
    if (viewport && viewport.scale !== 1) return
    const visible = viewport ? viewport.offsetTop + viewport.height : window.innerHeight
    // A moment out of portrait (a rotation, a resize on the way) keeps the lift it had: dropping it
    // then sank the bar, with nothing to bring it back.
    if (window.innerHeight < window.innerWidth) return
    const next = typing()
      ? 0
      : barOverflow(bar.getBoundingClientRect().bottom + lift, visible, window.screen.height)
    if (next === lift) return
    lift = next
    bar.style.setProperty('--bar-lift', `${lift}px`)
  }
  // The keyboard takes about a third of a second to leave; measure during and after it.
  const settle = () => {
    check()
    for (const ms of [120, 400, 800]) timers.push(setTimeout(check, ms))
  }
  // While the page scrolls, and above all while it bounces at an end, the visible area moves under
  // the bar: measured then, the lift dropped to nothing and the bar sank below the edge, with no
  // event left to bring it back. Scrolling measures once it has stopped.
  let scrolling: ReturnType<typeof setTimeout> | undefined
  let scrolledAt = 0
  const scrolled = () => {
    scrolledAt = Date.now()
    clearTimeout(scrolling)
    scrolling = setTimeout(check, SCROLL_SETTLE_MS)
  }
  // The safety net waits for a still page, like a scroll does.
  const recheck = setInterval(() => {
    if (Date.now() - scrolledAt > SCROLL_SETTLE_MS) check()
  }, RECHECK_MS)
  check()
  const targets: EventTarget[] = [window, window.visualViewport].filter((x) => !!x) as EventTarget[]
  for (const target of targets) target.addEventListener('resize', check)
  window.visualViewport?.addEventListener('scroll', scrolled)
  window.addEventListener('scroll', scrolled, { passive: true })
  document.addEventListener('visibilitychange', check)
  document.addEventListener('focusin', check)
  document.addEventListener('focusout', settle)
  window.addEventListener('pageshow', settle)
  window.addEventListener('popstate', settle)
  return () => {
    clearInterval(recheck)
    window.removeEventListener('pageshow', settle)
    window.removeEventListener('popstate', settle)
    for (const target of targets) target.removeEventListener('resize', check)
    window.visualViewport?.removeEventListener('scroll', scrolled)
    window.removeEventListener('scroll', scrolled)
    clearTimeout(scrolling)
    document.removeEventListener('visibilitychange', check)
    document.removeEventListener('focusin', check)
    document.removeEventListener('focusout', settle)
    for (const timer of timers) clearTimeout(timer)
  }
}
