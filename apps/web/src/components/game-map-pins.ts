/** The pins of a game's map: HTML buttons kept in step with what the map's source has on screen.
 * Apart from the engine so it can be tested without WebGL; the engine places each one. From afar
 * the source groups nearby spots: a group is a bubble with how many there are and a ring split by
 * their categories; up close each spot is a pin in its category's color. */
import type { MapPoint } from './game-map'

/** What a placed marker must do: go away. */
export interface MarkerLike {
  remove: () => unknown
}

/** The part of the map the pins read: the spots and groups its source has on screen now. */
export interface Spots {
  querySourceFeatures: (source: string) => {
    properties: unknown
    geometry: unknown
  }[]
}

type Entry = { marker: MarkerLike; el: HTMLButtonElement }

export type Shown = {
  points: MapPoint[]
  done: Set<string>
  selected: string | null
  icons: Record<string, string>
  /** Each category's color, a CSS value: the game's accent for all of them. */
  colors: Record<string, string>
  /** The categories in their order: a group counts each one under c0, c1… in this order. */
  categories: string[]
}

/** Every category wears the game's accent: the icon tells them apart, not a color. */
const ACCENT = 'var(--map-accent)'

export function categoryColors(ids: string[]): Record<string, string> {
  return Object.fromEntries(ids.map((id) => [id, ACCENT]))
}

/** One pin: the category's icon from the page's sprite, like <Icon>; it lives outside React. */
export function pin(icon: string, label: string, color?: string) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'map-pin'
  el.setAttribute('aria-label', label)
  if (color) el.style.setProperty('--pin', color)
  el.innerHTML = `<span class="map-pin-head"><svg class="icon" aria-hidden="true" focusable="false"><use href="#icon-${icon}"></use></svg></span>`
  return el
}

/** The ring around a group: one arc per category, as long as its share, with a thin gap between. */
export function ring(counts: number[], colors: string[]) {
  const total = counts.reduce((a, n) => a + n, 0)
  if (!total) return 'none'
  const parts = counts.map((n, i) => [n, colors[i]] as const).filter(([n]) => n > 0)
  // One color alone is a whole ring, with no gap.
  if (new Set(parts.map(([, color]) => color)).size === 1)
    return `conic-gradient(${parts[0][1]} 0 360deg)`
  const gap = 3
  let at = 0
  // A ring of several colors, one arc each.
  const stops: string[] = []
  for (const [n, color] of parts) {
    const end = at + (n / total) * 360
    stops.push(`${color} ${at.toFixed(2)}deg ${Math.max(at, end - gap).toFixed(2)}deg`)
    stops.push(`transparent ${Math.max(at, end - gap).toFixed(2)}deg ${end.toFixed(2)}deg`)
    at = end
  }
  return `conic-gradient(${stops.join(', ')})`
}

/** A group of spots: a bubble with the count and the ring of its categories. */
export function bubble(count: number, background: string, label: string) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = `map-cluster${count >= 100 ? ' is-big' : ''}`
  el.setAttribute('aria-label', label)
  el.style.setProperty('--ring', background)
  el.innerHTML = `<span>${count}</span>`
  return el
}

type Group = { key: string; id: number; count: number; counts: number[]; at: [number, number] }

/** The spots and groups the source has on screen now, by key. Only those get a marker: hundreds
 * of HTML markers across the whole world would make panning stutter. */
export function onScreen(m: Spots, categories: string[] = []) {
  const want = new Map<string, [number, number]>()
  const groups = new Map<string, Group>()
  for (const f of m.querySourceFeatures('spots')) {
    const p = (f.properties ?? {}) as Record<string, unknown>
    const at = (f.geometry as { coordinates?: [number, number] }).coordinates
    if (!at) continue
    if (p.cluster) {
      const id = Number(p.cluster_id)
      const count = Number(p.point_count)
      // The same group keeps its key while it holds the same spots; a new count is a new bubble.
      const key = `group:${id}:${count}`
      groups.set(key, {
        key,
        id,
        count,
        counts: categories.map((_, i) => Number(p[`c${i}`] ?? 0)),
        at,
      })
    } else if (typeof p.id === 'string') want.set(p.id, at)
  }
  return { spots: want, groups }
}

/** The HTML markers in step with the source: new ones added, gone ones removed, pins restyled. */
export function syncMarkers(
  m: Spots,
  markers: Map<string, Entry>,
  shown: Shown,
  on: {
    select: (id: string | null) => void
    expand: (group: number, at: [number, number]) => void
    place: (el: HTMLButtonElement, lngLat: [number, number]) => MarkerLike
    /** How a group reads to a screen reader: "265 spots here". */
    groupLabel: (count: number) => string
  },
) {
  const byId = new Map(shown.points.map((p) => [p.id, p]))
  const { spots, groups } = onScreen(m, shown.categories)
  // Right after a filter changes, the map's source can still hand back the spots it showed before;
  // only the spots shown now get a pin, or a pin of another category would linger.
  const want = new Map([...spots].filter(([id]) => byId.has(id)))
  for (const [key, { marker }] of markers)
    if (!want.has(key) && !groups.has(key)) {
      marker.remove()
      markers.delete(key)
    }
  for (const [key, g] of groups)
    if (!markers.has(key)) {
      const el = bubble(
        g.count,
        ring(
          g.counts,
          shown.categories.map((c) => shown.colors[c] ?? ACCENT),
        ),
        on.groupLabel(g.count),
      )
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        on.expand(g.id, g.at)
      })
      markers.set(key, { marker: on.place(el, g.at), el })
    }
  for (const [id, lngLat] of want) {
    const point = byId.get(id)
    let entry = markers.get(id)
    if (!entry) {
      const el = pin(
        shown.icons[point?.category ?? ''] ?? 'map',
        point?.title ?? point?.category ?? '',
        shown.colors[point?.category ?? ''],
      )
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        on.select(id)
      })
      entry = { marker: on.place(el, lngLat), el }
      markers.set(id, entry)
    }
    entry.el.classList.toggle('is-done', shown.done.has(id))
    entry.el.classList.toggle('is-approx', !!point?.approx)
    entry.el.classList.toggle('is-selected', shown.selected === id)
    entry.el.setAttribute('aria-pressed', String(shown.selected === id))
  }
}
