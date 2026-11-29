/** The map's search: as the player types, a short list of what matches (whole categories first,
 * then spots) to pick from. A spot flies the map to it; a category shows it alone. The arrows move
 * through the list, Enter picks and Escape clears. */
import { type KeyboardEvent, type ReactNode, useId, useMemo, useState } from 'react'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { Icon } from '../ui/icon'
import './game-map-search.css'

const messages = defineMessages({
  [Language.PtBR]: {
    search: 'Buscar no mapa',
    results: 'Resultados da busca',
    spots: { one: '{count} ponto', other: '{count} pontos' },
    nothing: 'Nada com “{query}”.',
    collected: 'coletado',
  },
  [Language.En]: {
    search: 'Search the map',
    results: 'Search results',
    spots: { one: '{count} spot', other: '{count} spots' },
    nothing: 'Nothing for “{query}”.',
    collected: 'collected',
  },
})

/** Text compared without case or accents. */
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export type SearchSpot = { id: string; title: string; place?: string; icon: string; done: boolean }
export type SearchCategory = { id: string; name: string; icon: string; total: number }

type Hit = { kind: 'category'; item: SearchCategory } | { kind: 'spot'; item: SearchSpot }

const MAX_CATEGORIES = 2
const MAX_SPOTS = 6

/** The best matches: a name that starts with the query before one that only contains it. */
function searchHits(query: string, categories: SearchCategory[], spots: SearchSpot[]) {
  const q = fold(query.trim())
  if (!q) return []
  const rank = (text: string) => {
    const at = fold(text).indexOf(q)
    return at < 0 ? -1 : at === 0 ? 0 : 1
  }
  const best = <T,>(items: T[], text: (t: T) => string, max: number) =>
    items
      .map((item) => ({ item, r: rank(text(item)) }))
      .filter((x) => x.r >= 0)
      .sort((a, b) => a.r - b.r)
      .slice(0, max)
      .map((x) => x.item)
  return [
    ...best(categories, (c) => c.name, MAX_CATEGORIES).map(
      (item): Hit => ({ kind: 'category', item }),
    ),
    ...best(spots, (s) => s.title, MAX_SPOTS).map((item): Hit => ({ kind: 'spot', item })),
  ]
}

/** The text with the matched part in bold; when folding changes its length, the text as it is. */
function marked(text: string, query: string): ReactNode {
  const q = fold(query.trim())
  const f = fold(text)
  const at = f.indexOf(q)
  if (!q || at < 0 || f.length !== text.length) return text
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  )
}

export function GameMapSearch({
  query,
  onQuery,
  categories,
  spots,
  onPickCategory,
  onPickSpot,
}: {
  query: string
  onQuery: (q: string) => void
  categories: SearchCategory[]
  spots: SearchSpot[]
  onPickCategory: (id: string) => void
  onPickSpot: (id: string) => void
}) {
  const t = useMessages(messages)
  const id = useId()
  const [active, setActive] = useState(0)
  const hits = useMemo(() => searchHits(query, categories, spots), [query, categories, spots])
  const open = !!query.trim()
  const pick = (hit: Hit | undefined) => {
    if (!hit) return
    if (hit.kind === 'category') onPickCategory(hit.item.id)
    else onPickSpot(hit.item.id)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((a) => (hits.length ? (a + step + hits.length) % hits.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(hits[active])
    } else if (e.key === 'Escape') onQuery('')
  }
  const optionId = (i: number) => `${id}-${i}`
  return (
    <div className="game-map-finder">
      <label className="game-map-search">
        <Icon name="search" />
        <span className="sr-only">{t('search')}</span>
        <input
          type="search"
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && hits[active] ? optionId(active) : undefined}
          placeholder={t('search')}
          value={query}
          onChange={(e) => {
            setActive(0)
            onQuery(e.target.value)
          }}
          onKeyDown={onKey}
        />
      </label>
      {open && (
        <div id={`${id}-list`} className="game-map-hits" role="listbox" aria-label={t('results')}>
          {hits.map((hit, i) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the input takes the keys for the list
            <div
              key={`${hit.kind}:${hit.item.id}`}
              id={optionId(i)}
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              className={`game-map-hit is-${hit.kind}${hit.kind === 'spot' && hit.item.done ? ' is-done' : ''}`}
              // Picking must not blur the input first, or the list would close under the tap.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(hit)}
            >
              <span className="game-map-hit-icon">
                <Icon name={hit.item.icon} />
              </span>
              <span className="game-map-hit-text">
                <b>{marked(hit.kind === 'category' ? hit.item.name : hit.item.title, query)}</b>
                <small>
                  {hit.kind === 'category'
                    ? t('spots', { count: hit.item.total })
                    : [hit.item.place, hit.item.done ? t('collected') : null]
                        .filter(Boolean)
                        .join(' · ')}
                </small>
              </span>
              <Icon name={hit.kind === 'category' ? 'layers' : 'chevron-right'} />
            </div>
          ))}
          {!hits.length && <p className="game-map-hits-none">{t('nothing', { query })}</p>}
        </div>
      )}
    </div>
  )
}
