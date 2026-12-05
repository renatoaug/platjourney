import { camelKeys, plain, q, RecordId, snakeKeys } from '../db.ts'
import { noticeWritten } from '../notice-scope.ts'
import type { Game } from './game.ts'
import { gameRef } from './game.ts'
import { userRef } from './user.ts'

/** An assistant connected through MCP, as the database stores it with what it saved (an enum);
 * the app shows its name. */
export type AssistantKey = 'claude' | 'chatgpt' | 'other'

export type TipKind =
  | 'start'
  | 'unlock'
  | 'chat'
  | 'session'
  | 'server'
  | 'route'
  | 'deal'
  | 'assistant'
  /** An answer Nexo owed: a question it could not answer, once the guide had it. */
  | 'answer'
  /** A game the player opened while it had no guide now has one. */
  | 'guide'
  /** A trophy notice that brings the platinum: the app offers to share it. */
  | 'platinum'
  /** The notice that closes a sitting: every trophy earned in it, and what comes next. */
  | 'recap'
export interface Tip {
  id: string
  kind: TipKind
  content: string
  game: Game | null
  /** A notice about several games: the first four, for their covers. */
  games?: Pick<Game, 'id' | 'name' | 'cover_url'>[]
  /** How many games it names, past the four covers too. */
  games_count?: number
  /** For a tip a connected assistant saved: which one. */
  assistant?: AssistantKey | null
  created_at: string
}

// Everything Nexo sends on its own (not a chat answer) is also a notification.
export async function logTip(
  user: string,
  kind: TipKind,
  content: string,
  game?: string,
  /** The games a notice about several names, when it has no single game. */
  games: string[] = [],
): Promise<void> {
  await q(
    `LET $tip = (CREATE ONLY tip CONTENT $data);
     IF $tip.kind != 'chat' {
       CREATE notification CONTENT { user: $tip.user, kind: $tip.kind, content: $tip.content, game: $tip.game, tip: $tip.id };
     };`,
    {
      data: {
        user: userRef(user),
        kind,
        content,
        ...(game ? { game: gameRef(game) } : {}),
        ...(games.length ? { games: games.map(gameRef) } : {}),
      },
    },
  )
  if (kind !== 'chat') noticeWritten()
}

/** A tip a connected assistant saved, for the history page under its name. Not a notification:
 * the player was in its chat when it was written. */
export async function logAssistantTip(
  user: string,
  assistant: AssistantKey,
  content: string,
  game?: string,
): Promise<void> {
  await q('CREATE tip CONTENT $data', {
    data: {
      user: userRef(user),
      kind: 'assistant',
      assistant,
      content,
      ...(game ? { game: gameRef(game) } : {}),
    },
  })
}

// The covers of a notice about several games: the first four, for the history's mosaic.
const GAMES =
  'array::slice(games ?? [], 0, 4).{id, name, cover_url} AS games, array::len(games ?? []) AS games_count'

export async function recentTips(user: string, limit = 30): Promise<Tip[]> {
  return plain(
    await q<Tip[]>(
      `SELECT *, game.* AS game, ${GAMES} FROM tip WHERE user = $user ORDER BY created_at DESC LIMIT $limit`,
      { user: userRef(user), limit },
    ),
  )
}

/** Resolve the persisted notice emitted by legacy producers that return text. */
export async function deliveredTip(user: string, content: string): Promise<string | undefined> {
  const rows = plain(
    await q<{ id: string }[]>(
      'SELECT id, created_at FROM tip WHERE user = $user AND content = $content ORDER BY created_at DESC LIMIT 1',
      { user: userRef(user), content },
    ),
  )
  return rows?.[0]?.id
}

/** A notification opens its own tip, including older items outside the first history page. */
export async function tipById(user: string, id: string): Promise<Tip | undefined> {
  if (!/^tip:[a-zA-Z0-9_-]+$/.test(id)) return undefined
  const rows = plain(
    await q<Tip[]>(
      `SELECT *, game.* AS game, ${GAMES} FROM tip WHERE id = $id AND user = $user LIMIT 1`,
      { id: new RecordId('tip', id.slice(4)), user: userRef(user) },
    ),
  )
  return rows?.[0]
}

/** The newest tip of one kind, for a notice that should not repeat the one before it. */
export async function lastTip(
  user: string,
  kind: TipKind,
): Promise<{ game: string | null; created_at: string; content: string } | undefined> {
  const [tip] = plain(
    await q<{ game: string | null; created_at: string; content: string }[]>(
      'SELECT game, created_at, content FROM tip WHERE user = $user AND kind = $kind ORDER BY created_at DESC LIMIT 1',
      { user: userRef(user), kind },
    ),
  )
  return tip
}

/** The next `limit` tips older than `before`, newest first: the history page's endless list. */
export async function tipsBefore(user: string, before: Date, limit = 30): Promise<Tip[]> {
  return plain(
    await q<Tip[]>(
      `SELECT *, game.* AS game, ${GAMES} FROM tip WHERE user = $user AND created_at < $before ORDER BY created_at DESC LIMIT $limit`,
      { user: userRef(user), before, limit },
    ),
  )
}

export interface Notification {
  id: string
  kind: Exclude<TipKind, 'chat' | 'assistant'>
  content: string
  game: Game | null
  read_at: string | null
  created_at: string
}

export async function recentNotifications(user: string, limit: number): Promise<Notification[]> {
  return plain(
    await q<Notification[]>(
      'SELECT *, game.* AS game FROM notification WHERE user = $user ORDER BY created_at DESC LIMIT $limit',
      { user: userRef(user), limit },
    ),
  )
}

export async function notificationsPage(
  user: string,
  page: number,
  size: number,
): Promise<{ items: Notification[]; total: number; unread: number }> {
  const [items, count] = await Promise.all([
    q<Notification[]>(
      'SELECT *, game.* AS game FROM notification WHERE user = $user ORDER BY created_at DESC LIMIT $size START $start',
      { user: userRef(user), size, start: (page - 1) * size },
    ).then(plain),
    q<{ total: number; unread: number }[]>(
      'SELECT count() AS total, math::sum(IF read_at = NONE { 1 } ELSE { 0 }) AS unread FROM notification WHERE user = $user GROUP ALL',
      { user: userRef(user) },
    ),
  ])
  return { items, total: count[0]?.total ?? 0, unread: count[0]?.unread ?? 0 }
}

export async function unreadNotifications(user: string): Promise<number> {
  const rows = await q<{ n: number }[]>(
    'SELECT count() AS n FROM notification WHERE user = $user AND read_at = NONE GROUP ALL',
    { user: userRef(user) },
  )
  return rows[0]?.n ?? 0
}

export async function markNotificationsRead(user: string): Promise<void> {
  await q('UPDATE notification SET read_at = time::now() WHERE user = $user AND read_at = NONE', {
    user: userRef(user),
  })
}

/** What Nexo wrote while the player was away and they have not seen yet: the answers it owed (an
 * `answer` notice still unread). The floating Nexo calls attention to them until the player opens
 * that game's conversation, or the bell. */
export interface NexoNews {
  count: number
  latest: {
    /** The game's id, or null for the conversation without a game. */
    game: string | null
    /** The player's PSN list for the game, to open its conversation; null when not in the library. */
    np: string | null
    name: string | null
    content: string
    created_at: string
  }
}

export async function nexoNews(user: string): Promise<NexoNews | null> {
  const rows = plain(
    await q<{ game: string | null; name: string | null; content: string; created_at: string }[]>(
      "SELECT game, game.name AS name, content, created_at FROM notification WHERE user = $user AND kind = 'answer' AND read_at = NONE ORDER BY created_at DESC",
      { user: userRef(user) },
    ),
  )
  const latest = rows[0]
  if (!latest) return null
  const game = latest.game ? String(latest.game) : null
  const [np] = game
    ? plain(
        await q<string[]>(
          'SELECT VALUE np_communication_id FROM title WHERE user = $user AND game = $game LIMIT 1',
          { user: userRef(user), game: gameRef(game) },
        ),
      )
    : []
  return {
    count: rows.length,
    latest: {
      game,
      np: np ?? null,
      name: latest.name ?? null,
      content: latest.content,
      created_at: latest.created_at,
    },
  }
}

/** The player opened a conversation: what Nexo left there for them counts as seen, in the bell too. */
export async function markNexoNewsRead(user: string, game: string | null): Promise<void> {
  await q(
    `UPDATE notification SET read_at = time::now() WHERE user = $user AND kind = 'answer' AND read_at = NONE AND ${game ? 'game = $game' : 'game = NONE'}`,
    { user: userRef(user), ...(game ? { game: gameRef(game) } : {}) },
  )
}

// Games whose server closing the user was already warned about.
export async function serverWarnedGames(user: string): Promise<Set<string>> {
  const rows = plain(
    await q<string[]>(
      "SELECT VALUE game FROM notification WHERE user = $user AND kind = 'server' AND game != NONE",
      { user: userRef(user) },
    ),
  )
  return new Set(rows)
}

export type ChatRole = 'user' | 'assistant'
export interface ChatMessage {
  game?: Game | null
  /** What the answer shows besides its text, as it was when written. */
  card?: GameCard | null
  id: string
  role: ChatRole
  content: string
  created_at: string
}

export interface GameCard {
  kind: 'game'
  game: string
  name: string
  coverUrl: string | null
  artUrl: string | null
  difficulty: number | null
  hours: number | null
  /** The player's progress, when they own it. */
  progress: number | null
}

export async function appendMessage(
  user: string,
  role: ChatRole,
  content: string,
  game?: string,
  card?: GameCard,
): Promise<void> {
  await q(
    'CREATE message SET user = $user, role = $role, content = $content, game = $game, card = $card',
    {
      user: userRef(user),
      role,
      content,
      game: game ? gameRef(game) : undefined,
      card: card ? snakeKeys(card) : undefined,
    },
  )
}

/** The latest messages, oldest first. Each game has its own conversation: `game` picks it (a game
 * id), `null` is the conversation without a game; left out, every message. */
export async function recentMessages(
  user: string,
  limit = 20,
  game?: string | null,
): Promise<ChatMessage[]> {
  const where = game === undefined ? '' : game === null ? ' AND game = NONE' : ' AND game = $game'
  const rows = plain(
    await q<ChatMessage[]>(
      `SELECT *, game.* AS game FROM message WHERE user = $user${where} ORDER BY created_at DESC LIMIT $limit`,
      { user: userRef(user), limit, ...(game ? { game: gameRef(game) } : {}) },
    ),
  )
  return rows.reverse().map((row) => (row.card ? { ...row, card: camelKeys(row.card) } : row))
}

/** Whether the player ever wrote to Nexo, for the first questions shown to who never did. */
export async function hasAskedNexo(user: string): Promise<boolean> {
  const rows = await q<unknown[]>(
    "SELECT VALUE id FROM message WHERE user = $user AND role = 'user' LIMIT 1",
    { user: userRef(user) },
  )
  return rows.length > 0
}

/** One conversation per game the player talked about, the latest first. */
export interface ChatThread {
  /** The game's id, or null for the messages without a game. */
  game: string | null
  name: string | null
  cover_url: string | null
  messages: number
  last_at: string
  /** The player's latest question there. */
  last_question: string | null
  /** The player's PSN list for the game, to switch the chat to it; null when not in the library. */
  np: string | null
}

export async function chatThreads(user: string): Promise<ChatThread[]> {
  const rows = plain(
    await q<{ game: string | null; messages: number; last_at: string }[]>(
      'SELECT game, count() AS messages, time::max(created_at) AS last_at FROM message WHERE user = $user GROUP BY game',
      { user: userRef(user) },
    ),
  )
  const threads = await Promise.all(
    rows.map(async (r) => {
      const game = r.game ? String(r.game) : null
      const [info] = game
        ? plain(
            await q<{ name: string; cover_url: string | null }[]>(
              'SELECT name, cover_url FROM $game',
              { game: gameRef(game) },
            ),
          )
        : []
      // ORDER BY needs its field selected, so the content comes inside a row.
      const [question] = plain(
        await q<{ content: string }[]>(
          `SELECT content, created_at FROM message WHERE user = $user AND role = 'user' AND ${game ? 'game = $game' : 'game = NONE'} ORDER BY created_at DESC LIMIT 1`,
          { user: userRef(user), ...(game ? { game: gameRef(game) } : {}) },
        ),
      )
      const [np] = game
        ? plain(
            await q<string[]>(
              'SELECT VALUE np_communication_id FROM title WHERE user = $user AND game = $game LIMIT 1',
              { user: userRef(user), game: gameRef(game) },
            ),
          )
        : []
      return {
        game,
        np: np ?? null,
        name: info?.name ?? null,
        cover_url: info?.cover_url ?? null,
        messages: r.messages,
        last_at: r.last_at,
        last_question: question?.content ?? null,
      }
    }),
  )
  return threads.sort((a, b) => b.last_at.localeCompare(a.last_at))
}
