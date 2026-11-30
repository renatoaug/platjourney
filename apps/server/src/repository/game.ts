import { gameId, one, plain, q, qEach, type RecordId } from '../db.ts'
import { type CatalogEntry, normalizeName, resolveGame } from '../igdb.ts'
import type { TitleProgress } from '../psn.ts'
import { GUIDE_READ } from './guide.ts'

export interface Game {
  id: string // "game:19561"
  name: string
  slug: string
  aliases: string[]
  platforms: string[]
  igdb_id: number | null
  np_communication_ids: string[]
  cover_url: string | null
  art_url?: string | null
  genres: string[]
  themes: string[]
  modes: string[]
  summary: string | null
  release_year: number | null
  rating: number | null
  screenshot_ids?: string[]
  developers?: string[]
  website?: string | null
  released_at?: string | null
  hypes?: number
  store_url?: string | null
}

export const gameRef = (id: string): RecordId => gameId(id.replace(/^game:/, ''))

// A store name, and now and then a trophy list's name, carries more than the game's name: the console, an edition tag, a
// free-to-play note ("Grand Theft Auto V (PlayStation®5)", "Terraria – PlayStation®4 Edition",
// "Worms [PS1 Emulation]", "Minecraft: PlayStation®5 Edition"). Without them it is the game's name.
const STORE_TAGS =
  /[([]?\s*(?:playstation\s*®?\s*[45](?:\s*edition)?|ps[45]|ps1 emulation|f2p|gratuito para jogar)\s*[)\]]?/gi
export const storeName = (name: string) =>
  name
    .replace(STORE_TAGS, ' ')
    .replace(/[\s–—:-]+$/, '')
    .trim()

export async function getGame(id: string): Promise<Game | undefined> {
  return plain(await one<Game>('SELECT * OMIT embedding FROM $id', { id: gameRef(id) }))
}

// `= $np` reads game_np_ids, where each list id is an entry of its own, so it matches a game holding
// $np among others. It relies on that index: without it, `=` compares the whole array. `$np IN`
// reads the whole catalog instead, and the ranking asks this for 40 titles at once.
async function gameByNp(np: string): Promise<Game | undefined> {
  return plain(
    await one<Game>('SELECT * OMIT embedding FROM game WHERE np_communication_ids = $np LIMIT 1', {
      np,
    }),
  )
}

// Normalized name and alias → game id for the whole catalog. Built once (the
// catalog has thousands of rows, each with an embedding) and kept up to date by
// the writes below, so resolving a library of hundreds of titles stays cheap.
let names: Map<string, string> | null = null
function remember(g: Pick<Game, 'id' | 'name' | 'aliases'>): void {
  if (!names) return
  for (const n of [g.name, ...g.aliases]) {
    const key = normalizeName(n)
    if (!names.has(key)) names.set(key, g.id)
  }
}
async function nameIndex(): Promise<Map<string, string>> {
  if (names) return names
  const rows = plain(
    await q<Pick<Game, 'id' | 'name' | 'aliases'>[]>('SELECT id, name, aliases FROM game'),
  )
  names = new Map()
  for (const g of rows) remember(g)
  return names
}

// Name lookup against canonical names and aliases, accent/case/symbol-insensitive.
export async function gameByName(name: string): Promise<Game | undefined> {
  const id = (await nameIndex()).get(normalizeName(name))
  return id ? getGame(id) : undefined
}

async function gameBySlug(slug: string): Promise<Game | undefined> {
  return plain(
    await one<Game>('SELECT * OMIT embedding FROM game WHERE slug = $slug LIMIT 1', { slug }),
  )
}

// Another copy of a game already in the catalog (PS3 and Vita lists, a played
// title named slightly differently): remember the new list id and name on it.
async function attach(game: Game, name: string, np?: string): Promise<Game> {
  const aliases = new Set(game.aliases)
  if (name !== game.name) aliases.add(name)
  const nps = new Set([...game.np_communication_ids, ...(np ? [np] : [])])
  await q('UPDATE $id SET aliases = $aliases, np_communication_ids = $nps', {
    id: gameRef(game.id),
    aliases: [...aliases],
    nps: [...nps],
  })
  const updated = { ...game, aliases: [...aliases], np_communication_ids: [...nps] }
  remember(updated)
  return updated
}

// Names, ids and pictures: the catalog entry's when it has them, then what was stored.
function identityFields(
  entry: CatalogEntry | null,
  existing: Game | undefined,
  name: string,
  slug: string,
  np?: string,
  platform?: string,
) {
  const aliases = new Set([...(existing?.aliases ?? []), ...(entry?.aliases ?? [])])
  const canonicalName = entry?.name ?? existing?.name ?? name
  if (name !== canonicalName) aliases.add(name)
  const nps = new Set([...(existing?.np_communication_ids ?? []), ...(np ? [np] : [])])
  return {
    name: canonicalName,
    slug,
    aliases: [...aliases],
    platforms: entry?.platforms ?? existing?.platforms ?? (platform ? [platform] : []),
    igdb_id: entry?.id,
    np_communication_ids: [...nps],
    cover_url: entry?.cover_url ?? existing?.cover_url ?? undefined,
    art_url: entry?.art_url ?? existing?.art_url ?? undefined,
  }
}

// What the game is about, also the catalog entry's first.
function detailFields(entry: CatalogEntry | null, existing: Game | undefined) {
  return {
    genres: entry?.genres ?? existing?.genres ?? [],
    themes: entry?.themes ?? existing?.themes ?? [],
    modes: entry?.modes ?? existing?.modes ?? [],
    summary: entry?.summary ?? existing?.summary ?? undefined,
    release_year: entry?.release_year ?? existing?.release_year ?? undefined,
    rating: entry?.rating ?? existing?.rating ?? undefined,
    screenshot_ids: entry?.screenshot_ids.length ? entry.screenshot_ids : existing?.screenshot_ids,
    developers: entry?.developers.length ? entry.developers : existing?.developers,
    website: entry?.website ?? existing?.website ?? undefined,
    hypes: entry?.hypes || existing?.hypes || undefined,
    store_url: entry?.store_url ?? existing?.store_url ?? undefined,
    released_at: releasedAt(entry, existing),
  }
}

function releasedAt(entry: CatalogEntry | null, existing: Game | undefined): Date | undefined {
  if (entry?.released_at) return new Date(entry.released_at)
  return existing?.released_at ? new Date(existing.released_at) : undefined
}

async function saveGame(
  key: string,
  slug: string,
  data: Record<string, unknown>,
  name: string,
  np?: string,
): Promise<Game> {
  const clean = Object.fromEntries(
    Object.entries(data).filter(([, v]) => v !== null && v !== undefined),
  )
  try {
    await q('UPSERT $id MERGE $data RETURN NONE', { id: gameId(key), data: clean })
    const game = (await getGame(key)) as Game
    remember(game)
    return game
  } catch (e) {
    // Two requests resolving the same new game at once: the other one won.
    const same = /already contains/.test((e as Error).message) ? await gameBySlug(slug) : undefined
    if (same) return attach(same, name, np)
    throw e
  }
}

export async function upsertFromCatalog(
  entry: CatalogEntry | null,
  name: string,
  np?: string,
  platform?: string,
): Promise<Game> {
  const key = entry ? String(entry.id) : `psn_${np ?? normalizeName(name).replace(/ /g, '_')}`
  const existing = plain(await one<Game>('SELECT * OMIT embedding FROM $id', { id: gameId(key) }))
  // A name with no Latin letters or digits ("ロケットリーグ") normalizes to nothing: such games
  // take their key as slug, or every one of them would share the empty slug, and the game.
  const slug =
    entry?.slug ??
    existing?.slug ??
    (normalizeName(name).replace(/ /g, '-') || key.replace(/_/g, '-'))
  if (!existing) {
    // The slug is unique: a game already holding it is this same game.
    const same = await gameBySlug(slug)
    if (same) return attach(same, name, np)
  }
  const data = {
    ...identityFields(entry, existing, name, slug, np, platform),
    ...detailFields(entry, existing),
  }
  return saveGame(key, slug, data, name, np)
}

// A PSN title maps to exactly one catalog game; unknown titles are resolved
// through IGDB once and remembered by their np_communication_id.
export async function gameForTitle(title: TitleProgress): Promise<Game> {
  const known = await gameByNp(title.npCommunicationId)
  if (known) return known
  // A list named for its console edition is the game's list: matched and stored by the game's name.
  const name = storeName(title.name) || title.name
  const entry = await resolveGame(name).catch(() => null)
  return upsertFromCatalog(entry, name, title.npCommunicationId, title.platform)
}

// Many titles at once: one query for everything already in the catalog. Unknown
// titles go through IGDB, or, with `viaIgdb` off, are matched by name only and
// left out when nothing matches (for features that only compare against the
// catalog, where a game IGDB would have to look up cannot be a match anyway).
// Keyed by np_communication_id.
export async function gamesForTitles(
  titles: TitleProgress[],
  viaIgdb = true,
): Promise<Map<string, Game>> {
  const out = new Map<string, Game>()
  if (titles.length === 0) return out
  const rows = plain(
    await qEach<Game>(
      'SELECT * OMIT embedding FROM game WHERE np_communication_ids = $each',
      titles.map((t) => t.npCommunicationId),
    ),
  )
  for (const g of rows) for (const np of g.np_communication_ids) out.set(np, g)
  for (const t of titles) {
    if (out.has(t.npCommunicationId)) continue
    const game = viaIgdb ? await gameForTitle(t) : await gameByName(t.name)
    if (game) out.set(t.npCommunicationId, game)
  }
  return out
}

// A name typed by a player: the catalog's game, or IGDB's when it knows the name. Nothing is
// stored for a name IGDB does not know, so free text never becomes a catalog game.
export async function catalogGameForName(
  name: string,
  platform?: string,
): Promise<Game | undefined> {
  const known = await gameByName(name)
  if (known) return known
  const entry = await resolveGame(name).catch(() => null)
  return entry ? upsertFromCatalog(entry, name, undefined, platform) : undefined
}

// Search only existing catalog records; never create a game from free text.
// Every catalog game whose name or alias has all the words of the query, or the query with its
// spaces dropped ("aila" finds "A.I.L.A", "spiderman" finds "Spider-Man"); exact and prefix
// matches first; empty for less than two characters.
export async function matchCatalog(query: string): Promise<string[]> {
  const needle = normalizeName(query.slice(0, 100))
  if (needle.length < 2) return []
  const joined = needle.replaceAll(' ', '')
  const matches = [...(await nameIndex())]
    .filter(
      ([name]) =>
        needle.split(' ').every((word) => name.includes(word)) ||
        name.replaceAll(' ', '').includes(joined),
    )
    .sort(
      ([a], [b]) =>
        Number(b === needle) - Number(a === needle) ||
        Number(b.startsWith(needle)) - Number(a.startsWith(needle)) ||
        a.localeCompare(b),
    )
  return [...new Set(matches.map(([, id]) => id))]
}

export async function searchCatalog(query: string): Promise<Game[]> {
  const ids = (await matchCatalog(query)).slice(0, 8)
  const games = await Promise.all(ids.map(getGame))
  return games.filter((g): g is Game => Boolean(g))
}

export type CatalogCard = Pick<
  Game,
  'id' | 'name' | 'cover_url' | 'platforms' | 'release_year' | 'rating'
> & {
  genres?: string[]
  /** The first scene of the game (an IGDB image id), for a card's art. */
  shot?: string | null
}

// What a list of games shows, for the whole catalog: a few fields per game, no embedding.
interface Release {
  id: string
  name: string
  cover_url: string | null
  platforms: string[]
  released_at: string
  /** The game has a trophy list, so it can be followed. */
  listed: boolean
  /** The guide's difficulty and hours, when it has one. */
  guide: { difficulty: number; hours: number } | null
}

/** PS4 and PS5 games released between `from` and `to`, with what PlatJourney has for them: the
 * `limit` most awaited before `now` and after it, each by date and, on the same day, most awaited
 * first. */
export async function releasesBetween(
  from: Date,
  to: Date,
  now = new Date(),
  limit = 24,
): Promise<Release[]> {
  const all = plain(
    await q<(Omit<Release, 'listed' | 'guide'> & { np: number; hypes: number | null })[]>(
      `SELECT id, name, cover_url, platforms, released_at, hypes, array::len(np_communication_ids ?? []) AS np
       FROM game WHERE released_at >= $from AND released_at < $to AND platforms CONTAINSANY ['PS4', 'PS5']`,
      { from, to },
    ),
  )
  const awaited = (a: { hypes: number | null }, b: { hypes: number | null }) =>
    (b.hypes ?? 0) - (a.hypes ?? 0)
  const top = (list: typeof all) => [...list].sort(awaited).slice(0, limit)
  const day = (iso: string) => iso.slice(0, 10)
  // Release days are midnight UTC: today's games are still coming up.
  const today = new Date(now.toISOString().slice(0, 10))
  const games = [
    ...top(all.filter((g) => new Date(g.released_at) < today)),
    ...top(all.filter((g) => new Date(g.released_at) >= today)),
  ]
    .sort((a, b) => day(a.released_at).localeCompare(day(b.released_at)) || awaited(a, b))
    .map(({ hypes: _hypes, ...g }) => g)
  const guides = plain(
    await qEach<{ game: string; difficulty: number | null; hours: number | null }>(
      `SELECT game, g.difficulty AS difficulty, g.hours AS hours FROM (SELECT game, ${GUIDE_READ} AS g FROM guide WHERE game = $each) WHERE g != NONE`,
      games.map((g) => gameRef(String(g.id))),
    ),
  )
  const byGame = new Map(guides.map((g) => [String(g.game), g]))
  return games.map(({ np, ...g }) => {
    const guide = byGame.get(String(g.id))
    return {
      ...g,
      listed: np > 0,
      guide: guide ? { difficulty: guide.difficulty ?? 0, hours: guide.hours ?? 0 } : null,
    }
  })
}

export async function catalogCards(): Promise<CatalogCard[]> {
  return plain(
    await q<CatalogCard[]>(
      'SELECT id, name, cover_url, platforms, release_year, rating, genres, screenshot_ids[0] AS shot FROM game',
    ),
  )
}
