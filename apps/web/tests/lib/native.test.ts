import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import {
  barOverflow,
  handoffLaunchScreen,
  hideLaunchScreen,
  isNative,
  keepBottomBarOnScreen,
  nativeStore,
  rememberBuddyNatively,
  share,
  tick,
  tickOnChoices,
} from '../../src/lib/native'

const w = window as Window & { Capacitor?: unknown }

afterEach(() => {
  mock.restore()
  delete w.Capacitor
  document.body.innerHTML = ''
})

describe('native bridge', () => {
  test('the app learns the buddy and the colors the page paints, for its own loading screen', () => {
    const remember = mock((_o: unknown) => Promise.resolve())
    w.Capacitor = { isNativePlatform: () => true, Plugins: { BootCover: { remember } } }
    // What the page paints: a hex, an rgb and a color(srgb) all come back as #rrggbb; an unknown
    // form is left out, so the app keeps its own default for it.
    const painted: Record<string, string> = {
      'var(--color-bg)': 'rgb(16, 18, 15)',
      'var(--color-accent)': 'color(srgb 1 0.435 0.816)',
      'var(--color-border)': 'rgba(29, 57, 45, 1)',
      'var(--color-fg-subtle)': 'oklch(0.7 0.05 160)',
      'var(--color-fg)': 'rgb(244, 251, 246)',
    }
    const style = spyOn(window, 'getComputedStyle').mockImplementation(
      (el: Element) =>
        ({ color: painted[(el as HTMLElement).style.color] ?? '' }) as CSSStyleDeclaration,
    )
    rememberBuddyNatively('cartucho')
    expect(remember).toHaveBeenCalledWith({
      buddy: 'cartucho',
      colors: {
        background: '#10120f',
        accent: '#ff6fd0',
        border: '#1d392d',
        foreground: '#f4fbf6',
      },
    })
    // The probes it read through are gone.
    expect(document.body.children).toHaveLength(0)
    style.mockRestore()
  })

  test('a browser has no bridge: nothing is native and a tick does nothing', () => {
    expect(isNative()).toBe(false)
    expect(() => tick()).not.toThrow()
    const frame = spyOn(globalThis, 'requestAnimationFrame')
    handoffLaunchScreen()()
    expect(frame).not.toHaveBeenCalled()
  })

  test('in the app, a tap on a tab ticks and a tap elsewhere does not', () => {
    const selectionChanged = mock(() => Promise.resolve())
    w.Capacitor = { isNativePlatform: () => true, Plugins: { Haptics: { selectionChanged } } }
    expect(isNative()).toBe(true)
    tickOnChoices()
    document.body.innerHTML = '<button role="tab"><span>Tab</span></button><p>text</p>'
    document.querySelector('span')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    document.querySelector('p')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(selectionChanged).toHaveBeenCalledTimes(1)
  })

  test('in the app, the launch screen fades out when asked', () => {
    const hide = mock(() => Promise.resolve())
    w.Capacitor = { isNativePlatform: () => true, Plugins: { SplashScreen: { hide } } }
    hideLaunchScreen()
    expect(hide).toHaveBeenCalledWith({ fadeOutDuration: 200 })
  })
})

function launch() {
  const hide = mock(() => Promise.resolve())
  w.Capacitor = { isNativePlatform: () => true, Plugins: { SplashScreen: { hide } } }
  const frames: FrameRequestCallback[] = []
  spyOn(globalThis, 'requestAnimationFrame').mockImplementation((fn) => {
    frames.push(fn)
    return frames.length
  })
  spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})
  return { hide, paint: () => frames.shift()?.(0) }
}

test('launch waits for the mascot to decode and a painted frame', async () => {
  const { hide, paint } = launch()
  document.body.innerHTML = '<img class="boot-nexo" alt="">'
  const image = document.querySelector('img') as HTMLImageElement
  let decoded = () => {}
  image.decode = () =>
    new Promise<void>((resolve) => {
      decoded = resolve
    })
  const stop = handoffLaunchScreen()
  paint()
  expect(hide).not.toHaveBeenCalled()
  decoded()
  await Promise.resolve()
  await Promise.resolve()
  paint()
  expect(hide).not.toHaveBeenCalled()
  paint()
  expect(hide).toHaveBeenCalledTimes(1)
  stop()
})

test('a broken mascot still hands over to the painted page', async () => {
  const { hide, paint } = launch()
  document.body.innerHTML = '<img class="boot-nexo" alt="">'
  const image = document.querySelector('img') as HTMLImageElement
  image.decode = () => Promise.reject(new Error('image unavailable'))
  const stop = handoffLaunchScreen()
  await Promise.resolve()
  await Promise.resolve()
  paint()
  paint()
  expect(hide).toHaveBeenCalledTimes(1)
  stop()
})

test('a stalled decode has a bounded wait and cannot hide twice when it later resolves', async () => {
  const { hide, paint } = launch()
  document.body.innerHTML = '<img class="boot-nexo" alt="">'
  const image = document.querySelector('img') as HTMLImageElement
  let decoded = () => {}
  image.decode = () =>
    new Promise<void>((resolve) => {
      decoded = resolve
    })
  let expire = () => {}
  spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void) => {
    expire = fn
    return 1
  }) as typeof setTimeout)
  const stop = handoffLaunchScreen()
  expire()
  paint()
  paint()
  expect(hide).toHaveBeenCalledTimes(1)
  decoded()
  await Promise.resolve()
  await Promise.resolve()
  paint()
  paint()
  expect(hide).toHaveBeenCalledTimes(1)
  stop()
})

test('cleanup cancels the old mount while a replacement can finish without a boot image', () => {
  const { hide, paint } = launch()
  const old = handoffLaunchScreen()
  old()
  paint()
  paint()
  expect(hide).not.toHaveBeenCalled()
  const current = handoffLaunchScreen()
  paint()
  paint()
  expect(hide).toHaveBeenCalledTimes(1)
  current()
})

describe('the bottom bar in the app', () => {
  const bar = (bottom: number) => {
    const el = document.createElement('aside')
    el.getBoundingClientRect = () => ({ bottom }) as DOMRect
    return el
  }

  test('the overflow is what sits below the screen or the visible area', () => {
    expect(barOverflow(852, 852, 852)).toBe(0)
    expect(barOverflow(800, 852, 852)).toBe(0)
    expect(barOverflow(911, 911, 852)).toBe(59)
    expect(barOverflow(852, 800, 852)).toBe(52)
  })

  test('in a browser it does nothing', () => {
    const el = bar(5000)
    keepBottomBarOnScreen(el)()
    expect(el.style.getPropertyValue('--bar-lift')).toBe('')
  })

  test('in the app it lifts a bar left below the screen and listens until cleaned up', () => {
    w.Capacitor = { isNativePlatform: () => true }
    const el = bar(window.screen.height + 59)
    const off = spyOn(window, 'removeEventListener')
    const stop = keepBottomBarOnScreen(el)
    const lift = el.style.getPropertyValue('--bar-lift')
    if (window.innerHeight >= window.innerWidth) expect(lift).toMatch(/^\d+px$/)
    stop()
    expect(off).toHaveBeenCalledWith('scroll', expect.any(Function))
  })

  test('while a field has the keyboard the bar stays put, and it is measured again when the field lets go', async () => {
    w.Capacitor = { isNativePlatform: () => true }
    if (window.innerHeight < window.innerWidth) return
    let bottom = window.screen.height + 59
    const el = document.createElement('aside')
    el.getBoundingClientRect = () => ({ bottom }) as DOMRect
    document.body.append(el)
    const field = document.createElement('input')
    document.body.append(field)
    const stop = keepBottomBarOnScreen(el)
    expect(el.style.getPropertyValue('--bar-lift')).toBe('59px')
    field.focus()
    window.dispatchEvent(new Event('resize'))
    expect(el.style.getPropertyValue('--bar-lift')).toBe('0px')
    // The keyboard went away with no resize of its own: the field letting go measures again.
    field.blur()
    bottom = window.screen.height
    await new Promise((r) => setTimeout(r, 150))
    expect(el.style.getPropertyValue('--bar-lift')).toBe('0px')
    bottom = window.screen.height + 59
    field.focus()
    field.blur()
    await new Promise((r) => setTimeout(r, 150))
    expect(el.style.getPropertyValue('--bar-lift')).toBe('59px')
    stop()
  })

  test('a field still focused after the keyboard closed does not hold the bar down', () => {
    w.Capacitor = { isNativePlatform: () => true }
    if (window.innerHeight < window.innerWidth) return
    const el = bar(window.screen.height + 59)
    document.body.append(el)
    const field = document.createElement('input')
    document.body.append(field)
    // The visible area is the whole window: no keyboard, whatever has the focus.
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: Object.assign(new EventTarget(), {
        scale: 1,
        offsetTop: 0,
        height: window.innerHeight,
      }),
    })
    try {
      const stop = keepBottomBarOnScreen(el)
      field.focus()
      window.dispatchEvent(new Event('resize'))
      expect(el.style.getPropertyValue('--bar-lift')).toBe('59px')
      stop()
    } finally {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined })
      field.remove()
    }
  })
})

describe('sharing the app', () => {
  const link = { title: 'PlatJourney', text: 'Oi', url: 'https://platjourney.com/' }
  const nav = navigator as unknown as { share?: unknown }
  const own = Object.getOwnPropertyDescriptor(nav, 'share')
  afterEach(() => {
    if (own) Object.defineProperty(nav, 'share', own)
    else delete nav.share
  })
  const pageShare = (fn: unknown) =>
    Object.defineProperty(nav, 'share', { value: fn, configurable: true, writable: true })

  test("the page's own share sheet comes first, and closing it is not a failure", async () => {
    pageShare(mock(() => Promise.resolve()))
    expect(await share(link)).toBe('shared')
    pageShare(mock(() => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' }))))
    expect(await share(link)).toBe('shared')
  })

  test("without one, the Android app's sheet opens; without either, the link is copied", async () => {
    pageShare(undefined)
    const sheet = mock(() => Promise.resolve())
    w.Capacitor = { isNativePlatform: () => true, Plugins: { AppShare: { share: sheet } } }
    expect(await share(link)).toBe('shared')
    expect(sheet).toHaveBeenCalledWith(link)
    delete w.Capacitor
    const copy = mock(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: copy },
      configurable: true,
    })
    expect(await share(link)).toBe('copied')
    expect(copy).toHaveBeenCalledWith(link.url)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('no')) },
      configurable: true,
    })
    expect(await share(link)).toBe('failed')
  })

  test('the store is known only inside the store apps', () => {
    expect(nativeStore()).toBeNull()
    w.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' }
    expect(nativeStore()).toBe('android')
    w.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'web' }
    expect(nativeStore()).toBeNull()
  })
})
