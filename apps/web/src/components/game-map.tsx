/** A game's interactive map: what there is to collect and where, over the game's own map. The
 * map engine loads only with this page (game-map-canvas.tsx); the points come from the server. */
import {
  type CSSProperties,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useApp } from '../app/app-state'
import { defineMessages, getLocale, Language, useMessages } from '../i18n/i18n'
import { api } from '../lib/api'
import { Icon } from '../ui/icon'
import { Sk } from '../ui/skeleton'
import { EmptyState, ErrorState } from '../ui/states'
import { categoryColors } from './game-map-pins'
import { fold, GameMapSearch, type SearchCategory, type SearchSpot } from './game-map-search'
import './game-map.css'

const messages = defineMessages({
  [Language.PtBR]: {
    title: 'Mapa',
    categories: 'O que mostrar',
    search: 'Buscar no mapa',
    hideDone: 'Esconder o que já coletei',
    filters: 'Categorias',
    showAll: 'Mostrar tudo',
    all: 'Tudo',
    found: '{done} / {total} achados',
    foundIn: '{name}: {done} / {total} achados',
    groupLabel: '{count} pontos aqui. Aproximar',
    collected: 'Coletado',
    collect: 'Marcar como coletado',
    uncollect: 'Desmarcar',
    close: 'Fechar',
    approx: 'Posição aproximada: o centro do bairro.',
    zoomIn: 'Aproximar',
    zoomOut: 'Afastar',
    none: 'Este jogo ainda não tem mapa.',
    noneFiltered: 'Nada para mostrar com esses filtros.',
    failed: 'Não deu para abrir o mapa agora.',
    retry: 'Tentar de novo',
    credit: 'Créditos do mapa',
  },
  [Language.En]: {
    title: 'Map',
    categories: 'What to show',
    search: 'Search the map',
    hideDone: 'Hide what I collected',
    filters: 'Categories',
    showAll: 'Show all',
    all: 'Everything',
    found: '{done} / {total} found',
    foundIn: '{name}: {done} / {total} found',
    groupLabel: '{count} spots here. Zoom in',
    collected: 'Collected',
    collect: 'Mark as collected',
    uncollect: 'Unmark',
    close: 'Close',
    approx: 'Approximate spot: the middle of the district.',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    none: 'This game has no map yet.',
    noneFiltered: 'Nothing to show with these filters.',
    failed: 'The map could not open right now.',
    retry: 'Try again',
    credit: 'Map credits',
  },
})

export interface MapCategory {
  id: string
  name: Record<string, string>
  icon: string
}

export interface MapPoint {
  id: string
  category: string
  lng: number
  lat: number
  title?: string
  detail?: string | Record<string, string>
  approx?: boolean
}

export interface GameMapData {
  background: 'water' | 'paper' | 'dark'
  minZoom: number
  maxZoom: number
  version?: number
  tileMaxZoom: number
  center: [number, number]
  bounds?: [number, number, number, number]
  zoom: number
  attribution: string
  tiles?: string
  categories: MapCategory[]
  points: MapPoint[]
}

type Loaded =
  | { state: 'loading' }
  | { state: 'none' }
  | { state: 'error' }
  | { state: 'ready'; map: GameMapData }

/** The game's map, or that it has none. A game without one gets no map page or card. */
export function useGameMap(game: string | undefined) {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)
  // A retry runs it again for the same game.
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt only re-runs it
  useEffect(() => {
    if (!game) return setLoaded({ state: 'none' })
    let live = true
    setLoaded({ state: 'loading' })
    api<GameMapData>(`/api/game-map?game=${encodeURIComponent(game)}`)
      .then((map) => live && setLoaded({ state: 'ready', map }))
      .catch(
        (e: { status?: number }) =>
          live && setLoaded({ state: e.status === 404 ? 'none' : 'error' }),
      )
    return () => {
      live = false
    }
  }, [game, attempt])
  return { loaded, retry: () => setAttempt((n) => n + 1) }
}

const categoryName = (c: MapCategory) => c.name[getLocale()] ?? c.name[Language.PtBR] ?? c.id

/** A spot's text in the page's language, else pt-BR, else the one text it has. */
const inLanguage = (text: string | Record<string, string> | undefined) =>
  typeof text === 'string' ? text : text ? (text[getLocale()] ?? text[Language.PtBR]) : undefined

// What the player marked as collected goes with the account. Someone without one (the public
// game page) keeps the marks on this device.
const collectedKey = (game: string) => `pj-map-collected:${game}`
const readLocal = (game: string) => {
  try {
    return new Set(JSON.parse(localStorage.getItem(collectedKey(game)) ?? '[]') as string[])
  } catch {
    return new Set<string>()
  }
}

function useCollected(game: string, signedIn: boolean) {
  const [done, setDone] = useState<Set<string>>(() => (signedIn ? new Set() : readLocal(game)))
  useEffect(() => {
    if (!signedIn) return
    let live = true
    api<{ spots: string[] }>(`/api/game-map/collected?game=${encodeURIComponent(game)}`)
      .then((r) => live && setDone(new Set(r.spots)))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [game, signedIn])
  const toggle = (id: string) => {
    const collected = !done.has(id)
    // The mark shows at once; the server's answer then holds every spot, from any device.
    setDone((prev) => {
      const next = new Set(prev)
      if (collected) next.add(id)
      else next.delete(id)
      if (!signedIn)
        try {
          localStorage.setItem(collectedKey(game), JSON.stringify([...next]))
        } catch {}
      return next
    })
    if (signedIn)
      api<{ spots: string[] }>('/api/game-map/collected', { game, spot: id, collected })
        .then((r) => setDone(new Set(r.spots)))
        .catch(() =>
          setDone((prev) => {
            const back = new Set(prev)
            if (collected) back.delete(id)
            else back.add(id)
            return back
          }),
        )
  }
  return { done, toggle }
}

const MapCanvas = lazy(() => import('./game-map-canvas'))

/** The map page: the request, then the map. */
export function GameMap({ game }: { game: string }) {
  const t = useMessages(messages)
  const { loaded, retry } = useGameMap(game)
  if (loaded.state === 'loading') return <GameMapSkeleton />
  if (loaded.state === 'none') return <EmptyState icon="map">{t('none')}</EmptyState>
  if (loaded.state === 'error')
    return (
      <ErrorState
        icon="map"
        action={
          <button type="button" onClick={retry}>
            {t('retry')}
          </button>
        }
      >
        {t('failed')}
      </ErrorState>
    )
  return <GameMapView game={game} map={loaded.map} />
}

/** Where the map starts down the page, kept in --map-top: on a phone it runs from there to the
 * bottom of the screen, and the header above it is taller in the iPhone app (the safe area) than
 * in a browser, so a fixed guess would push the panel under the tab bar. */
function useMapTop() {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () =>
      el.style.setProperty('--map-top', `${el.getBoundingClientRect().top + window.scrollY}px`)
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return ref
}

/** The map with its panel and the card of the chosen spot; takes the data as it is. */
export function GameMapView({ game, map }: { game: string; map: GameMapData }) {
  const t = useMessages(messages)
  const top = useMapTop()
  const signedIn = useApp().me.visitor !== true
  const { done, toggle } = useCollected(game, signedIn)
  // The one category the panel shows alone; null shows all of them.
  const [only, setOnly] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  // A link can open the map already searching (Nexo's "Ver no mapa: <set>" adds `q`).
  const [query, setQuery] = useState(
    () => new URLSearchParams(window.location.search).get('q')?.slice(0, 80) ?? '',
  )
  const [selected, setSelected] = useState<string | null>(null)
  const [credit, setCredit] = useState(false)
  const icons = useMemo(() => Object.fromEntries(map.categories.map((c) => [c.id, c.icon])), [map])
  const colors = useMemo(() => categoryColors(map.categories.map((c) => c.id)), [map])
  const names = useMemo(
    () => Object.fromEntries(map.categories.map((c) => [c.id, fold(categoryName(c))])),
    [map],
  )
  const shown = useMemo(() => {
    const q = fold(query.trim())
    return map.points.filter(
      (p) =>
        (!only || p.category === only) &&
        !(missing && done.has(p.id)) &&
        (!q ||
          fold(p.title ?? '').includes(q) ||
          fold(inLanguage(p.detail) ?? '').includes(q) ||
          names[p.category]?.includes(q)),
    )
  }, [map, only, missing, done, query, names])
  // Each category's size and how much of it is collected: the bar and the list read them.
  const counts = useMemo(
    () =>
      map.categories.map((c) => {
        const pts = map.points.filter((p) => p.category === c.id)
        return { c, total: pts.length, done: pts.filter((p) => done.has(p.id)).length }
      }),
    [map, done],
  )
  // What the search can offer: the categories and every spot, by name.
  const searchCategories = useMemo<SearchCategory[]>(
    () => counts.map(({ c, total }) => ({ id: c.id, name: categoryName(c), icon: c.icon, total })),
    [counts],
  )
  const searchSpots = useMemo<SearchSpot[]>(() => {
    const byId = Object.fromEntries(map.categories.map((c) => [c.id, c]))
    return map.points.map((p) => {
      const c = byId[p.category]
      return {
        id: p.id,
        title: p.title ?? (c ? categoryName(c) : p.category),
        place: c ? categoryName(c) : undefined,
        icon: c?.icon ?? 'map',
        done: done.has(p.id),
      }
    })
  }, [map, done])
  const doneAll = counts.reduce((a, x) => a + x.done, 0)
  const total = map.points.length
  const filtered = !!only || missing || !!query.trim()
  const point = map.points.find((p) => p.id === selected) ?? null
  const category = point ? map.categories.find((c) => c.id === point.category) : undefined
  return (
    <section ref={top} className={`game-map is-${map.background}`} aria-label={t('title')}>
      <Suspense fallback={<div className="game-map-canvas" aria-busy="true" />}>
        <MapCanvas
          game={game}
          map={map}
          points={shown}
          icons={icons}
          colors={colors}
          done={done}
          selected={selected}
          onSelect={setSelected}
          labels={{
            zoomIn: t('zoomIn'),
            zoomOut: t('zoomOut'),
            group: (count) => t('groupLabel', { count }),
          }}
        />
      </Suspense>
      {!shown.length && <p className="game-map-filtered">{t('noneFiltered')}</p>}
      {point ? (
        <SpotCard
          point={point}
          category={category}
          color={colors[point.category]}
          done={done.has(point.id)}
          onClose={() => setSelected(null)}
          onToggle={() => toggle(point.id)}
        />
      ) : (
        <MapPanel
          counts={counts}
          colors={colors}
          only={only}
          onPick={setOnly}
          missing={missing}
          onMissing={() => setMissing((m) => !m)}
          query={query}
          searchCategories={searchCategories}
          searchSpots={searchSpots}
          onPickCategory={(id) => {
            setOnly(id)
            setQuery('')
          }}
          onPickSpot={(id) => {
            setQuery('')
            setSelected(id)
          }}
          onQuery={(q) => {
            // A search looks through the whole map: the category shown alone gives way to it.
            setQuery(q)
            if (q.trim()) setOnly(null)
          }}
          total={total}
          doneAll={doneAll}
          filtered={filtered}
          onShowAll={() => {
            setOnly(null)
            setMissing(false)
            setQuery('')
          }}
        />
      )}
      {/* Only a map whose license asks for credit carries one, behind an info button. */}
      {map.attribution && (
        <div className="game-map-credit">
          <button
            type="button"
            aria-label={t('credit')}
            aria-expanded={credit}
            onClick={() => setCredit((c) => !c)}
          >
            <Icon name="info" />
          </button>
          {credit && <p>{map.attribution}</p>}
        </div>
      )}
    </section>
  )
}

type CategoryCount = { c: MapCategory; total: number; done: number }

/** The card of the chosen spot: what it is, where, and the mark as collected. */
function SpotCard({
  point,
  category,
  color,
  done,
  onClose,
  onToggle,
}: {
  point: MapPoint
  category: MapCategory | undefined
  color: string | undefined
  done: boolean
  onClose: () => void
  onToggle: () => void
}) {
  const t = useMessages(messages)
  return (
    <article className="card game-map-spot">
      <span className="game-map-spot-icon" style={{ '--pin': color } as CSSProperties}>
        <Icon name={category?.icon ?? 'map'} />
      </span>
      <div className="game-map-spot-copy">
        {/* A spot without a name of its own is named by its category, said once. */}
        {point.title && <small>{category ? categoryName(category) : ''}</small>}
        <b>{point.title ?? (category ? categoryName(category) : '')}</b>
        {inLanguage(point.detail) && <p>{inLanguage(point.detail)}</p>}
        {point.approx && <p className="game-map-spot-approx">{t('approx')}</p>}
      </div>
      <button type="button" className="game-map-close" aria-label={t('close')} onClick={onClose}>
        <Icon name="close" />
      </button>
      <button
        type="button"
        className={`game-map-collect${done ? ' ghost' : ''}`}
        onClick={onToggle}
      >
        <Icon name="check" /> {done ? t('uncollect') : t('collect')}
      </button>
    </article>
  )
}

/** The panel along the bottom: search, the progress, and the filter, open only when asked: one
 * category alone or all of them, and hiding what is collected. */
function MapPanel({
  counts,
  colors,
  only,
  onPick,
  missing,
  onMissing,
  query,
  onQuery,
  searchCategories,
  searchSpots,
  onPickCategory,
  onPickSpot,
  total,
  doneAll,
  filtered,
  onShowAll,
}: {
  counts: CategoryCount[]
  colors: Record<string, string>
  only: string | null
  onPick: (id: string | null) => void
  missing: boolean
  onMissing: () => void
  query: string
  onQuery: (q: string) => void
  searchCategories: SearchCategory[]
  searchSpots: SearchSpot[]
  onPickCategory: (id: string) => void
  onPickSpot: (id: string) => void
  total: number
  doneAll: number
  filtered: boolean
  onShowAll: () => void
}) {
  const t = useMessages(messages)
  const [open, setOpen] = useState(false)
  const picked = only ? counts.find((x) => x.c.id === only) : undefined
  return (
    <div className={`game-map-panel${query.trim() ? ' is-searching' : ''}`}>
      <div className="game-map-panel-bar">
        <GameMapSearch
          query={query}
          onQuery={onQuery}
          categories={searchCategories}
          spots={searchSpots}
          onPickCategory={onPickCategory}
          onPickSpot={onPickSpot}
        />
        <button
          type="button"
          className="game-map-round"
          aria-label={t('filters')}
          title={t('filters')}
          aria-expanded={open}
          aria-pressed={filtered && !query.trim() ? true : undefined}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="layers" />
        </button>
      </div>
      <div className="game-map-found">
        <span
          className="game-map-found-ring"
          style={{ '--done': `${total ? (doneAll / total) * 100 : 0}%` } as CSSProperties}
          aria-hidden="true"
        />
        <span>
          {picked
            ? t('foundIn', { name: categoryName(picked.c), done: picked.done, total: picked.total })
            : t('found', { done: doneAll, total })}
        </span>
        {filtered && (
          <button type="button" className="text-link" onClick={onShowAll}>
            {t('showAll')}
          </button>
        )}
      </div>
      {/* Every category as wide as its share of the map; one turned off fades. */}
      <div className="game-map-share" aria-hidden="true">
        {counts.map(({ c, total: n }) => (
          <i
            key={c.id}
            className={only && only !== c.id ? 'is-off' : undefined}
            style={{ flexGrow: n, background: colors[c.id] }}
          />
        ))}
      </div>
      {open && (
        <fieldset className="game-map-cats">
          <legend className="sr-only">{t('categories')}</legend>
          <button type="button" aria-pressed={!only} onClick={() => onPick(null)}>
            <span className="game-map-cat-icon">
              <Icon name="layers" />
            </span>
            <span className="game-map-cat-name">{t('all')}</span>
            <small>
              {doneAll}/{total}
            </small>
          </button>
          {counts.map(({ c, total: n, done: d }) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={only === c.id}
              onClick={() => onPick(only === c.id ? null : c.id)}
              style={{ '--pin': colors[c.id] } as CSSProperties}
            >
              <span className="game-map-cat-icon">
                <Icon name={c.icon} />
              </span>
              <span className="game-map-cat-name">{categoryName(c)}</span>
              <small>
                {d}/{n}
              </small>
            </button>
          ))}
          <button
            type="button"
            className="game-map-hide-done"
            aria-pressed={missing}
            onClick={onMissing}
          >
            <span className="game-map-check" aria-hidden="true">
              {missing && <Icon name="check" />}
            </span>
            {t('hideDone')}
          </button>
        </fieldset>
      )}
    </div>
  )
}

/** The map's shape while it loads: a blank map with the panel along the bottom. */
export function GameMapSkeleton() {
  return (
    <section className="game-map" aria-busy="true">
      <div className="game-map-canvas" />
      <div className="game-map-panel">
        <div className="game-map-panel-bar">
          <Sk w="100%" h={40} />
        </div>
        <Sk w="160px" h={14} />
        <Sk w="100%" h={6} />
      </div>
    </section>
  )
}
