/** A sideways drag with a finger on a phone: left goes forward (1), right goes back (-1). A drag
 * that is mostly up or down is a scroll and is left to the page; a mouse never swipes. The tap that
 * ends a swipe does not also press the button under the finger. Spread the handlers on the element,
 * and give it `touch-action: pan-y` so the browser keeps the sideways drag for it. */
import { type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from 'react'

/** How far the finger travels sideways, in pixels, before it counts as a swipe. */
const MIN_DISTANCE = 48

export function useSwipe(onSwipe: (direction: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  return {
    onPointerDown(e: PointerEvent) {
      swiped.current = false
      start.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }
    },
    onPointerUp(e: PointerEvent) {
      const from = start.current
      start.current = null
      if (!from) return
      const dx = e.clientX - from.x
      const dy = e.clientY - from.y
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return
      swiped.current = true
      onSwipe(dx < 0 ? 1 : -1)
    },
    onPointerCancel() {
      start.current = null
    },
    // The click that follows a swipe lands on whatever was under the finger: it is not a tap.
    onClickCapture(e: MouseEvent) {
      if (!swiped.current) return
      swiped.current = false
      e.preventDefault()
      e.stopPropagation()
    },
  }
}

// Whether this device was already shown that the journey swipes: once a swipe happened, never again.
const HINT_KEY = 'pj-swipe-hint-seen'

const hintSeen = () => {
  try {
    return localStorage.getItem(HINT_KEY) === '1'
  } catch {
    return true
  }
}

/** The one-time hint that a screen swipes: shown on a touch screen until the first swipe there,
 * then never again on this device. `done` hides it and remembers. */
export function useSwipeHint() {
  const [show, setShow] = useState(
    () => window.matchMedia?.('(pointer: coarse)').matches === true && !hintSeen(),
  )
  const done = useCallback(() => {
    setShow(false)
    try {
      localStorage.setItem(HINT_KEY, '1')
    } catch {}
  }, [])
  return { show, done }
}

/** Whether an element has come into view, once: from then on it stays true. While `enabled` is
 * false it never watches. For a hint that plays when the player scrolls to it, not before. */
export function useSeen<T extends Element>(enabled: boolean, threshold = 0.6) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!enabled || seen || !el || typeof IntersectionObserver === 'undefined') return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setSeen(true)
        watch.disconnect()
      },
      { threshold },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [enabled, seen, threshold])
  return { ref, seen }
}
