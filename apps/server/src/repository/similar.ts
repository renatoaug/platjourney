import { camelKeys, plain, q, qEach, type RecordId } from '../db.ts'
import type { Game } from './game.ts'
import { gameRef } from './game.ts'
import { GUIDE_READ } from './guide.ts'
import { userRef } from './user.ts'

// The graph between catalog games: similar_to (IGDB's similar games) and expansion_of (an expansion
// to its base game), plus the series ids on each game. Written by `bun run catalog:similar`.

const refs = (ids: string[]) => ids.map(gameRef)

export interface SimilarEdge {
  /** The game the edge starts from. */
  seed: string
  game: string
  rank: number
}

/** Every similar_to edge out of these games. */
export async function similarEdges(seeds: string[]): Promise<SimilarEdge[]> {
  if (seeds.length === 0) return []
  return plain(
    await qEach<SimilarEdge>(
      'SELECT in AS seed, out AS game, rank FROM similar_to WHERE in = $each',
      refs(seeds),
    ),
  )
}

/** Platinums of these candidates earned by other players who also platinumed one of the seeds. */
export async function peerPlatinums(
  user: string,
  seeds: string[],
  candidates: string[],
): Promise<{ user: string; game: string }[]> {
  if (seeds.length === 0 || candidates.length === 0) return []
  // The peers through platinum_game, then each peer's platinums through platinum_user_np: two `IN`
  // lists over the whole table took seconds with a library of a few dozen games.
  const peers = await qEach<RecordId>(
    'SELECT VALUE user FROM platinum WHERE game = $each AND user != $user',
    refs(seeds),
    { user: userRef(user) },
  )
  const wanted = new Set(candidates)
  return plain(
    await qEach<{ user: string; game: string }>(
      'SELECT user, game FROM platinum WHERE user = $each',
      peers,
    ),
  ).filter((p) => wanted.has(String(p.game)))
}

/** What a guide says that the recommendations show and the player's rules look at. */
export interface GuideFacts {
  game: string
  difficulty?: number | null
  hours?: number | null
  playthroughs?: number | null
  hasMissables?: boolean | null
  hasOnline?: boolean | null
  /** How many online trophies the guide lists. */
  onlineTrophies?: number | null
  /** The trophy tied to a difficulty: null when the guide says there is none, absent when it does
   * not say. */
  difficultyTrophy?: string | null
}

/** The facts of the guides of these games; games without a guide are left out. */
export async function guideFacts(ids: string[]): Promise<GuideFacts[]> {
  if (ids.length === 0) return []
  return plain(
    await qEach<GuideFacts>(
      `SELECT game, g.difficulty AS difficulty, g.hours AS hours, g.playthroughs AS playthroughs,
         g.has_missables AS has_missables, g.has_online AS has_online,
         array::len(g.online_trophies ?? []) AS online_trophies,
         g.difficulty_trophy AS difficulty_trophy
       FROM (SELECT game, ${GUIDE_READ} AS g FROM guide WHERE game = $each) WHERE g != NONE`,
      refs(ids),
    ),
  ).map(camelKeys)
}

export async function gamesByIds(ids: string[]): Promise<Game[]> {
  if (ids.length === 0) return []
  return plain(await q<Game[]>('SELECT * OMIT embedding FROM $ids', { ids: refs(ids) }))
}

/** expansion_of edges that touch these games, in either direction. */
export async function expansionLinks(
  ids: string[],
): Promise<{ expansion: string; base: string }[]> {
  if (ids.length === 0) return []
  return plain(
    await q<{ expansion: string; base: string }[]>(
      'SELECT in AS expansion, out AS base FROM expansion_of WHERE in IN $ids OR out IN $ids',
      { ids: refs(ids) },
    ),
  )
}

/** The series ids of these games, for the ones that have any. */
export async function seriesOf(ids: string[]): Promise<{ id: string; series: number[] }[]> {
  if (ids.length === 0) return []
  return plain(
    await qEach<{ id: string; series: number[] | null }>('SELECT id, series FROM $each', refs(ids)),
  ).filter((r): r is { id: string; series: number[] } => Boolean(r.series?.length))
}

/** Games with a guide in any of these series. */
export async function guidedInSeries(
  series: number[],
): Promise<{ id: string; series: number[] }[]> {
  if (series.length === 0) return []
  // The series' games first, through game_series, then which of them have a guide: joining every
  // guide to its game read the whole guide table.
  const games = await qEach<RecordId>('SELECT VALUE id FROM game WHERE series = $each', series)
  return plain(
    await qEach<{ id: string; series: number[] }>(
      `SELECT game AS id, game.series AS series FROM guide WHERE game = $each AND ${GUIDE_READ} != NONE`,
      games,
    ),
  )
}

/** The game's similar games, the most similar first. */
export async function similarOf(game: string): Promise<{ game: string; rank: number }[]> {
  return plain(
    await q<{ game: string; rank: number }[]>(
      'SELECT out AS game, rank FROM similar_to WHERE in = $id ORDER BY rank',
      { id: gameRef(game) },
    ),
  )
}

/** Replaces a game's links: its similar_to edges, its expansion_of edge and its series. The game's
 * updated_at is the caller's to hold. */
export async function writeRelations(
  game: string,
  links: { similar: { game: string; rank: number }[]; base: string | null; series: number[] },
): Promise<void> {
  const id = gameRef(game)
  const similar = links.similar.map((s) => ({ in: id, out: gameRef(s.game), rank: s.rank }))
  const base = links.base ? [{ in: id, out: gameRef(links.base) }] : []
  await q(
    [
      'DELETE similar_to WHERE in = $id;',
      'DELETE expansion_of WHERE in = $id;',
      ...(similar.length ? ['INSERT RELATION INTO similar_to $similar RETURN NONE;'] : []),
      ...(base.length ? ['INSERT RELATION INTO expansion_of $base RETURN NONE;'] : []),
      'UPDATE $id SET series = $series RETURN NONE;',
    ].join('\n'),
    { id, similar, base, series: links.series.length ? links.series : undefined },
  )
}
