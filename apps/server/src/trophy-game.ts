import type { GameContext } from './nexo.ts'
import { catalogTrophies, type TitleProgress } from './psn.ts'
import { recentMessages } from './repository/activity.ts'
import type { Game } from './repository/game.ts'
import type { User } from './repository/user.ts'

// The chat's question box names the trophy it was opened on ("Sobre o troféu **X**: …"), and a
// trophy tip asked from the list is stored as "Dica para o troféu **X**".
const ABOUT =
  /^\s*(?:sobre o trof[eé]u|about the trophy|dica para o trof[eé]u|tip for the trophy)\s+\*\*(.+?)\*\*/iu
// A free question names a trophy of another game only when it says it is about a trophy.
const SAYS_TROPHY = /trof[eé]u|trophy/iu
// Shorter names ("Go", "Ace") read as ordinary words in a sentence.
const MIN_FREE_NAME = 4
// How far back the player's other conversations count, and how many of their latest games are
// searched when none of those has the trophy.
const HISTORY_MESSAGES = 60
const LIBRARY_GAMES = 24

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[*_"“”'’]/g, '')
    .trim()
    .toLowerCase()

function mentions(text: string, name: string): boolean {
  const escaped = plain(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(plain(text))
}

/** The trophy a message is explicitly about, from the chat's prefix; null for a free question. */
export function namedTrophy(text: string): string | null {
  return text.match(ABOUT)?.[1]?.trim() || null
}

type Names = { name: string; nameEn?: string }[]
const names = (list: Names) => list.flatMap((t) => [t.name, t.nameEn ?? '']).filter(Boolean)

/** Whether a list has the trophy: by its name in either language. */
const hasTrophy = (list: Names, trophy: string) =>
  names(list).some((n) => plain(n) === plain(trophy))

/** The trophy of a list a free question names, the longest first ("Kamikaze Run" over "Kamikaze"). */
function freeMention(text: string, list: Names): string | null {
  return (
    names(list)
      .filter((n) => plain(n).length >= MIN_FREE_NAME && mentions(text, n))
      .sort((a, b) => b.length - a.length)[0] ?? null
  )
}

/** Where a game of the player's other conversations or library is: their own title when they have
 * one, else the catalog game. */
export type TrophyHome = { name: string; title?: TitleProgress; game?: Game }

export type TrophyGame =
  | { kind: 'here' }
  | { kind: 'elsewhere'; home: TrophyHome; trophy: string }
  | { kind: 'ambiguous'; homes: TrophyHome[]; trophy: string }

const listOf = async (nps: string[]) => (await catalogTrophies(nps).catch(() => null))?.trophies

type Talked = { game: Game; said: string[] }
type Found = { home: TrophyHome; trophy: string; mentioned: boolean }

/** The player's other conversations, the latest first, each game once with what was said in it. */
async function otherConversations(user: User, open?: string): Promise<Talked[]> {
  const history = (await recentMessages(user.id, HISTORY_MESSAGES)).reverse()
  const talked = new Map<string, Talked>()
  for (const m of history) {
    if (!m.game?.id || m.game.id === open) continue
    const seen = talked.get(m.game.id) ?? { game: m.game, said: [] }
    seen.said.push(m.content)
    talked.set(m.game.id, seen)
  }
  return [...talked.values()]
}

/** The trophy a list has for the question: the one it names, or the one a free question mentions. */
function trophyIn(list: Names, text: string, asked: string | null): string | null {
  if (!asked) return freeMention(text, list)
  return hasTrophy(list, asked) ? asked : null
}

/** The games of those conversations whose list has the trophy. */
async function inConversations(
  talked: Talked[],
  text: string,
  asked: string | null,
  own: TitleProgress[],
): Promise<Found[]> {
  const found: Found[] = []
  for (const { game, said } of talked) {
    const list = await listOf(game.np_communication_ids ?? [])
    const trophy = list ? trophyIn(list, text, asked) : null
    if (!trophy) continue
    const title = own.find((t) => game.np_communication_ids?.includes(t.npCommunicationId))
    found.push({
      home: title ? { name: title.name, title } : { name: game.name, game },
      trophy,
      mentioned: said.some((s) => mentions(s, trophy)),
    })
  }
  // The conversations that already brought the trophy up come first; a free question counts only
  // those.
  const mentioned = found.filter((f) => f.mentioned)
  return mentioned.length || !asked ? mentioned : found
}

/** The player's latest games, besides the open one and the ones already searched, whose list has
 * the trophy. */
async function inLibrary(
  asked: string,
  own: TitleProgress[],
  skip: Set<string>,
): Promise<TrophyHome[]> {
  const latest = own
    .filter((t) => !skip.has(t.npCommunicationId))
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    .slice(0, LIBRARY_GAMES)
  const lists = await Promise.all(latest.map((t) => listOf([t.npCommunicationId])))
  return latest
    .filter((_, i) => hasTrophy(lists[i] ?? [], asked))
    .map((title) => ({ name: title.name, title }))
}

function verdict(homes: TrophyHome[], trophy: string): TrophyGame | null {
  if (homes.length === 1) return { kind: 'elsewhere', home: homes[0], trophy }
  if (homes.length > 1) return { kind: 'ambiguous', homes, trophy }
  return null
}

/**
 * The game a question about a trophy belongs to when the chat's open game does not have it: the
 * games of the player's previous messages first (the ones that already talked about the trophy
 * before the rest), then their latest games. A free question only looks at their previous
 * conversations, only when it says it is about a trophy, and only at a trophy that conversation
 * already brought up. Two or more games with the trophy at the same step: the player is asked
 * which one.
 */
export async function trophyGame(
  user: User,
  text: string,
  ctx: GameContext | undefined,
  titles: () => Promise<TitleProgress[]>,
): Promise<TrophyGame> {
  const here = { kind: 'here' } as const
  const asked = namedTrophy(text)
  if (!asked && !SAYS_TROPHY.test(text)) return here
  if (ctx && trophyIn(ctx.trophies, text, asked)) return here
  const own = [...(await titles().catch(() => [] as TitleProgress[]))]
  const talked = await otherConversations(user, ctx?.game.id)
  const found = await inConversations(talked, text, asked, own)
  const fromTalk =
    found[0] &&
    verdict(
      found.map((f) => f.home),
      found[0].trophy,
    )
  if (fromTalk) return fromTalk
  if (!asked) return here
  const skip = new Set([
    ...talked.flatMap(({ game }) => game.np_communication_ids ?? []),
    ...(ctx?.game.np_communication_ids ?? []),
    ...(ctx ? [ctx.title.npCommunicationId] : []),
  ])
  return verdict(await inLibrary(asked, own, skip), asked) ?? here
}

/** A "which game?" question waiting for the player's answer: the question it held back, the
 * games offered in their order, the conversation it was asked in and when. */
type Pending = { question: string; homes: TrophyHome[]; game: string | null; at: number }

// One per player, in memory: the reply comes right after the question, and a restart only means
// the next reply is read as a question of its own, as it was before.
const pending = new Map<string, Pending>()
// After this long a reply is no longer taken as the answer to the question.
const CHOICE_MS = 30 * 60_000
// A part of a game's name shorter than this ("a", "de") says nothing about which game.
const MIN_PART = 3

/** Keeps the "which game?" question just asked, so the player's reply can pick one of its games. */
export function askedWhich(
  user: User,
  question: string,
  homes: TrophyHome[],
  game: string | null,
): void {
  pending.set(user.id, { question, homes, game, at: Date.now() })
}

/** The game a reply picks among the options: its number, its name, the name inside a sentence, or
 * a clear part of it ("Chuva" for "Chuva Escura") that only one option has. */
function picked(reply: string, homes: TrophyHome[]): TrophyHome | undefined {
  const number = reply.match(/^\s*(?:#|n[º°o]?\s*)?(\d{1,2})\s*[.)º°]?\s*$/iu)?.[1]
  if (number) return homes[Number(number) - 1]
  const said = plain(reply)
    .replace(/[.!?,;:]+$/u, '')
    .trim()
  const one = (match: (h: TrophyHome) => boolean) => {
    const hits = homes.filter(match)
    return hits.length === 1 ? hits[0] : undefined
  }
  return (
    one((h) => plain(h.name) === said) ??
    one((h) => mentions(reply, h.name)) ??
    (said.length >= MIN_PART ? one((h) => mentions(h.name, said)) : undefined)
  )
}

/**
 * The answer to the last "which game?" question, when this message is one: in the same
 * conversation, within CHOICE_MS, naming one of the games offered. The caller then asks the
 * question it held back in that game. The question waits for one reply only: whatever the player
 * says next, it is gone.
 */
export function chosenGame(
  user: User,
  text: string,
  game: string | null,
): { home: TrophyHome; question: string } | null {
  const waiting = pending.get(user.id)
  if (!waiting) return null
  pending.delete(user.id)
  if (waiting.game !== game || Date.now() - waiting.at > CHOICE_MS) return null
  const home = picked(text, waiting.homes)
  return home ? { home, question: waiting.question } : null
}
