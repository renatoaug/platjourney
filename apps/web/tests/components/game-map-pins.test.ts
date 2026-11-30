import { expect, test } from 'bun:test'
import {
  bubble,
  categoryColors,
  onScreen,
  pin,
  ring,
  syncMarkers,
} from '../../src/components/game-map-pins'

const feature = (id: string, at: [number, number]) => ({
  properties: { id },
  geometry: { coordinates: at },
})

test('a pin is a labelled button with the category icon', () => {
  const el = pin('cards', 'Sammy')
  expect(el.getAttribute('aria-label')).toBe('Sammy')
  expect(el.innerHTML).toContain('#icon-cards')
})

test('pins follow what is on screen: added, restyled, removed, and a click chooses the spot', () => {
  let shownNow = [feature('a', [1, 2]), feature('b', [3, 4]), { properties: {}, geometry: {} }]
  const map = { querySourceFeatures: () => shownNow }
  expect([...onScreen(map).spots.keys()]).toEqual(['a', 'b'])
  const markers = new Map()
  const removed: string[] = []
  const chosen: (string | null)[] = []
  const placed: [number, number][] = []
  const shown = {
    points: [
      { id: 'a', category: 'cards', lng: 1, lat: 2, title: 'A' },
      { id: 'b', category: 'banks', lng: 3, lat: 4, approx: true },
    ],
    done: new Set(['a']),
    selected: 'b',
    icons: { cards: 'cards' },
    colors: { cards: 'var(--map-accent)' },
    categories: ['cards', 'banks'],
  }
  const on = {
    expand: () => {},
    groupLabel: (n: number) => `${n} pontos`,
    select: (id: string | null) => chosen.push(id),
    place: (el: HTMLButtonElement, at: [number, number]) => {
      placed.push(at)
      return { remove: () => removed.push(el.getAttribute('aria-label') ?? '') }
    },
  }
  syncMarkers(map, markers, shown, on)
  expect(placed).toEqual([
    [1, 2],
    [3, 4],
  ])
  const a = markers.get('a').el as HTMLButtonElement
  const b = markers.get('b').el as HTMLButtonElement
  expect(a.classList.contains('is-done')).toBe(true)
  expect(b.classList.contains('is-approx')).toBe(true)
  expect(b.getAttribute('aria-pressed')).toBe('true')
  expect(b.innerHTML).toContain('#icon-map')
  a.click()
  expect(chosen).toEqual(['a'])
  shownNow = [feature('b', [3, 4])]
  syncMarkers(map, markers, { ...shown, selected: null }, on)
  expect(removed).toEqual(['A'])
  expect(markers.has('a')).toBe(false)
  expect(b.getAttribute('aria-pressed')).toBe('false')
  expect(placed).toHaveLength(2)
})

test('a spot the source still has from before the filter changed gets no pin', () => {
  const map = { querySourceFeatures: () => [feature('old', [1, 1]), feature('new', [2, 2])] }
  const markers = new Map()
  const shown = {
    points: [{ id: 'new', category: 'cards', lng: 2, lat: 2 }],
    done: new Set<string>(),
    selected: null,
    icons: { cards: 'cards' },
    colors: {},
    categories: ['cards'],
  }
  syncMarkers(map, markers, shown, {
    select: () => {},
    expand: () => {},
    groupLabel: () => '',
    place: () => ({ remove: () => {} }),
  })
  expect([...markers.keys()]).toEqual(['new'])
})

test("every category wears the game's accent, so a group's ring is whole", () => {
  const colors = categoryColors(['a', 'b', 'c'])
  expect(new Set(Object.values(colors))).toEqual(new Set(['var(--map-accent)']))
  expect(pin('cards', 'A', colors.a).style.getPropertyValue('--pin')).toBe('var(--map-accent)')
  expect(ring([2, 5, 1], Object.values(colors))).toBe('conic-gradient(var(--map-accent) 0 360deg)')
})

test('a group is a bubble with its count and a ring split by its categories; a tap opens it', () => {
  expect(ring([3, 0], ['red', 'blue'])).toBe('conic-gradient(red 0 360deg)')
  const split = ring([1, 1], ['red', 'blue'])
  expect(split).toContain('red 0.00deg 177.00deg')
  expect(split).toContain('blue 180.00deg 357.00deg')
  const el = bubble(120, split, '120 pontos')
  expect(el.textContent).toBe('120')
  expect(el.classList.contains('is-big')).toBe(true)
  const group = {
    properties: { cluster: true, cluster_id: 7, point_count: 5, c0: 3, c1: 2 },
    geometry: { coordinates: [1, 1] },
  }
  const map = { querySourceFeatures: () => [group] }
  const markers = new Map()
  const expanded: [number, [number, number]][] = []
  const shown = {
    points: [],
    done: new Set<string>(),
    selected: null,
    icons: {},
    colors: { cards: 'red', banks: 'blue' },
    categories: ['cards', 'banks'],
  }
  syncMarkers(map, markers, shown, {
    select: () => {},
    expand: (id, at) => expanded.push([id, at]),
    groupLabel: (n) => `${n} pontos aqui`,
    place: () => ({ remove: () => {} }),
  })
  const entry = markers.get('group:7:5')
  expect(entry.el.getAttribute('aria-label')).toBe('5 pontos aqui')
  expect(entry.el.style.getPropertyValue('--ring')).toContain('red')
  entry.el.click()
  expect(expanded).toEqual([[7, [1, 1]]])
})
