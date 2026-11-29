/** The map engine (MapLibre) with the game's tiles and its pins. Loaded on demand by game-map.tsx:
 * the engine is heavy and only this page needs it. The CSP build runs its worker from our own
 * origin, so the page's policy needs no blob: scripts. */
import maplibregl from 'maplibre-gl/dist/maplibre-gl-csp'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-csp-worker?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef } from 'react'
import type { GameMapData, MapPoint } from './game-map'
import { type MarkerLike, type Spots, syncMarkers } from './game-map-pins'

maplibregl.setWorkerUrl(workerUrl)

// The token behind each kind of map, where its picture ends.
const BACKGROUND = { water: '--color-map-water', paper: '--color-map-paper', dark: '--color-bg' }

// Room for the panel along the bottom and the zoom buttons on the right.
const FIT_PADDING = { top: 24, bottom: 150, left: 24, right: 60 }

// How close spots must be, in screen pixels, to join one bubble.
const GROUP_RADIUS = 44
/** How many zoom levels below the closest the spots stop grouping: about a hundred pins on screen
 * at most, so they show without the player having to go all the way in. */
const LOOSE_BELOW_MAX = 4

const css = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function GameMapCanvas({
  game,
  map,
  points,
  icons,
  colors,
  done,
  selected,
  onSelect,
  labels,
}: {
  /** The catalog id (game:25076) whose tiles to show. */
  game: string
  map: GameMapData
  points: MapPoint[]
  icons: Record<string, string>
  /** Each category's color, a CSS value. */
  colors: Record<string, string>
  done: Set<string>
  selected: string | null
  onSelect: (id: string | null) => void
  labels: { zoomIn: string; zoomOut: string; group: (count: number) => string }
}) {
  const box = useRef<HTMLDivElement>(null)
  const engine = useRef<maplibregl.Map | null>(null)
  const markers = useRef(new Map<string, { marker: MarkerLike; el: HTMLButtonElement }>())

  // The latest handler, read by the map's own click listener, which is set up once.
  const select = useRef(onSelect)
  select.current = onSelect

  // The map is built once per game; the points and the selection update it below.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilding on every render would reset the view
  useEffect(() => {
    if (!box.current) return
    const m = new maplibregl.Map({
      container: box.current,
      style: {
        version: 8,
        sources: {
          game: {
            type: 'raster',
            // Published maps load their tiles straight from where they live; else through the app.
            tiles: [
              map.tiles ??
                `${location.origin}/api/game-map/tile?game=${encodeURIComponent(game)}&v=${map.version ?? 1}&z={z}&x={x}&y={y}`,
            ],
            // On a dense screen each tile covers half the space, so the map loads one level
            // sharper instead of enlarging blurry tiles.
            tileSize: window.devicePixelRatio > 1 ? 128 : 256,
            maxzoom: map.tileMaxZoom,
          },
        },
        layers: [
          {
            id: 'bg',
            type: 'background',
            paint: {
              'background-color': css(BACKGROUND[map.background]),
            },
          },
          { id: 'game', type: 'raster', source: 'game', paint: { 'raster-fade-duration': 150 } },
        ],
      },
      // The whole world in view, clear of the filters on top; without bounds, the saved view.
      ...(map.bounds
        ? {
            bounds: map.bounds,
            fitBoundsOptions: { padding: FIT_PADDING },
          }
        : { center: map.center, zoom: map.zoom }),
      minZoom: map.minZoom,
      maxZoom: map.maxZoom,
      renderWorldCopies: false,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    })
    m.touchZoomRotate.disableRotation()
    // The box may not have its final size when the map is made (the page still laying out), and
    // a fit that does not fit falls back to the world's middle: fit again once it has loaded.
    if (map.bounds) {
      const bounds = map.bounds
      m.once('load', () => {
        m.resize()
        m.fitBounds(bounds, { padding: FIT_PADDING, duration: 0 })
      })
    }
    m.on('click', () => select.current(null))
    engine.current = m
    return () => {
      m.remove()
      engine.current = null
      markers.current.clear()
    }
  }, [map])

  // The latest of what the pins show, read when the map moves (the sync below runs outside React).
  const categories = map.categories.map((c) => c.id)
  const state = useRef({ points, done, selected, icons, colors, categories })
  state.current = { points, done, selected, icons, colors, categories }
  const groupLabel = useRef(labels.group)
  groupLabel.current = labels.group

  // The pins follow the source; the sync runs outside React, on the map's own events.
  const sync = useRef(() => {})
  sync.current = () => {
    const m = engine.current
    if (!m?.getSource('spots') || !m.isSourceLoaded('spots')) return
    syncMarkers(m as unknown as Spots, markers.current, state.current, {
      select: (id) => select.current(id),
      // A bubble opens to the zoom where its spots come apart.
      expand: (group, at) => {
        const src = m.getSource('spots') as maplibregl.GeoJSONSource | undefined
        src
          ?.getClusterExpansionZoom(group)
          .then((zoom) =>
            m.easeTo({ center: at, zoom: Math.min(zoom + 0.5, m.getMaxZoom()), duration: 450 }),
          )
          .catch(() => m.easeTo({ center: at, zoom: m.getZoom() + 2 }))
      },
      groupLabel: (count) => groupLabel.current(count),
      place: (el, lngLat) =>
        new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(lngLat).addTo(m),
    })
  }

  // The spots as a source, kept in step with the filters. The map's own settings (its zoom range,
  // its categories) only change with a new map, which builds a new engine and runs this again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    const m = engine.current
    if (!m) return
    const data: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: points.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: { id: p.id, category: p.category },
      })),
    }
    const apply = () => {
      const src = m.getSource('spots') as maplibregl.GeoJSONSource | undefined
      if (src) src.setData(data)
      else {
        // Nearby spots join in a bubble until close in; each bubble counts its spots per category
        // (c0, c1… in the categories' order) for the ring around it.
        m.addSource('spots', {
          type: 'geojson',
          data,
          cluster: true,
          clusterRadius: GROUP_RADIUS,
          clusterMaxZoom: Math.max(map.minZoom, map.maxZoom - LOOSE_BELOW_MAX - 1),
          clusterProperties: Object.fromEntries(
            map.categories.map((c, i) => [
              `c${i}`,
              ['+', ['case', ['==', ['get', 'category'], c.id], 1, 0]],
            ]),
          ),
        })
        // An invisible layer: the source only computes what is on screen while a layer uses it.
        m.addLayer({
          id: 'spots',
          type: 'circle',
          source: 'spots',
          paint: { 'circle-opacity': 0, 'circle-radius': 1 },
        })
        m.on('sourcedata', (e) => e.sourceId === 'spots' && sync.current())
        m.on('moveend', () => sync.current())
      }
      // A new filter: the old pins go, the engine builds the new ones.
      for (const { marker } of markers.current.values()) marker.remove()
      markers.current.clear()
    }
    if (m.isStyleLoaded()) apply()
    else m.once('load', apply)
  }, [points])

  // Collected and chosen pins change their look in place.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the sync reads
  useEffect(() => {
    sync.current()
  }, [done, selected])

  // The chosen spot comes into view above the card that covers the bottom of the map, close
  // enough to stand as a pin of its own (one picked in the search may sit inside a bubble).
  useEffect(() => {
    const p = points.find((x) => x.id === selected)
    const m = engine.current
    if (!p || !m) return
    const loose = map.maxZoom - LOOSE_BELOW_MAX
    const zoom = Math.max(m.getZoom(), loose)
    m.easeTo({
      center: [p.lng, p.lat],
      zoom,
      offset: [0, -60],
      duration: zoom > m.getZoom() + 0.5 ? 700 : 350,
    })
  }, [selected, points, map.maxZoom])

  return (
    <>
      <div ref={box} className="game-map-canvas" />
      <div className="game-map-zoom">
        <button type="button" aria-label={labels.zoomIn} onClick={() => engine.current?.zoomIn()}>
          <svg className="icon" aria-hidden="true" focusable="false">
            <use href="#icon-plus" />
          </svg>
        </button>
        <button type="button" aria-label={labels.zoomOut} onClick={() => engine.current?.zoomOut()}>
          <svg className="icon" aria-hidden="true" focusable="false">
            <use href="#icon-minus" />
          </svg>
        </button>
      </div>
    </>
  )
}
