import { AiError, ai } from './ai.ts'
import { aiContext } from './ai-context.ts'
import { tagged } from './costs.ts'
import { focusAfter, storyTrophy, todaysFocus } from './focus.ts'
import { mapSummary } from './game-map.ts'
import type { Guide } from './guide.ts'
import { hookFor } from './hooks.ts'
import { defineMessages, Language, translator } from './i18n.ts'
import { markCheer, progressMark } from './marks.ts'
import {
  bringsPlatinum,
  celebrateLine,
  detailFor,
  missableCheer,
  nameFor,
  ongoingTrophies,
  openMissables,
  recapList,
  startLists,
  welcomeLine,
} from './notices.ts'
import { planFacts } from './plan-facts.ts'
import { aroundModel } from './plugins.ts'
import type { TitleGroups, TitleProgress, TrophyStatus } from './psn.ts'
import {
  appendMessage,
  logTip,
  recentMessages,
  recentNotifications,
} from './repository/activity.ts'
import type { Game } from './repository/game.ts'
import type { User } from './repository/user.ts'

const messages = defineMessages({
  [Language.PtBR]: {
    trophyTip: 'Dica para o troféu **{trophy}**',
    moderated:
      'Essa mensagem eu não posso responder. Bora voltar pro jogo? Me pergunta de troféu, guia ou do que fazer agora.',
  },
  [Language.En]: {
    trophyTip: 'Tip for the trophy **{trophy}**',
    moderated:
      'I cannot answer that message. Back to the game? Ask me about a trophy, the guide or what to do next.',
  },
})

export interface GameContext {
  game: Game
  title: TitleProgress
  trophies: TrophyStatus[]
  guide?: Guide
  groups?: TitleGroups | null
  // Hours played so far, from PSN (may lag a session behind).
  hoursPlayed?: number | null
  // False for a game outside the player's library, chosen to talk about before buying it.
  owned?: boolean
  /** Picked from PSN presence: the player's profile does not list the game yet (watcher.ts). */
  unlisted?: boolean
}

// `at` lets the AI service tell this sitting from a question asked again days later.
type Turn = { role: 'user' | 'assistant'; content: string; at: string }

// The chat so far plus the latest automatic notices, in order, so a reply like
// "e o próximo?" to a trophy notice has what it refers to. Notices are not chat
// turns: they are shown to the model as what Nexo said on its own.
async function conversation(user: User, game?: string): Promise<Turn[]> {
  const [messages, notices] = await Promise.all([
    // Each game is its own conversation: the model sees this game's turns only.
    recentMessages(user.id, 12, game ?? null),
    recentNotifications(user.id, 3),
  ])
  return [
    ...messages.map((m) => ({ at: m.created_at, role: m.role, content: m.content })),
    ...notices.map((n) => ({
      at: n.created_at,
      role: 'assistant' as const,
      content: `(Aviso automático${n.game ? ` sobre ${n.game.name}` : ''}) ${n.content}`,
    })),
  ]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map(({ role, content, at }) => ({ role, content, at }))
}

// Every call here is model work the plugins may refuse (see plugins.ts). With `remember`, the
// conversation goes along and the exchange is stored in it.
function ask(
  user: User,
  action: 'chat' | 'tip',
  path: string,
  body: Record<string, unknown>,
  remember?: { text: string; game?: string },
  game?: string,
): Promise<string> {
  return aroundModel({ user, action, game: game ?? remember?.game }, () =>
    tagged({ user: user.id, buddyName: user.buddy_name, action }, async () => {
      const history = remember ? { history: await conversation(user, remember.game) } : {}
      const { text } = await ai<{ text: string }>(path, { ...body, ...history })
      if (remember) {
        await appendMessage(user.id, 'user', remember.text, remember.game)
        await appendMessage(user.id, 'assistant', text, remember.game)
      }
      return text
    }),
  )
}

// `route` is the guide's note on what comes next, written into the same message.
/** The notice for a game just started. `recommended`: it was Nexo's recommendation, so the notice
 * opens glad the player followed it. */
export async function proactiveTip(
  user: User,
  ctx: GameContext,
  route?: string,
  recommended?: { daysAgo: number; why: string },
  /** Sent as written after Nexo's words: the stretch's collectibles (watcher.ts). */
  after?: string,
  /** The trophies the game came with: PSN lists a game only once its first trophy pops. */
  firsts: TrophyStatus[] = [],
  /** A new account: the game was already under way with this many trophies, none of them news. */
  welcome?: number,
): Promise<string> {
  // The next trophy is the server's, the same the session notice names.
  const focus = todaysFocus(ctx)
  // The missables and what keeps going the whole game go as our own lists after Nexo's words: Nexo
  // leaves them out.
  const ongoing = ongoingTrophies(ctx)
  const missables = openMissables(ctx, after)
  const said = await ask(
    user,
    'tip',
    '/nexo/tip',
    {
      kind: 'start',
      context: aiContext(ctx, user),
      ...(firsts.length ? { unlocked: firsts } : {}),
      // Names and descriptions in the player's language, the ones the notice shows.
      ...(ongoing.length ? { ongoing: ongoing.map((t) => nameFor(user, t)) } : {}),
      ...(missables.length
        ? { missables: missables.filter((m) => !m.hidden).map((m) => nameFor(user, m.trophy)) }
        : {}),
      ...(focus.trophy
        ? {
            focus: {
              trophy: nameFor(user, focus.trophy),
              detail: detailFor(user, focus.trophy),
              trick: focus.trick,
            },
          }
        : {}),
      ...(route ? { route } : {}),
      ...(recommended ? { recommended } : {}),
      ...(welcome !== undefined ? { welcome } : {}),
    },
    undefined,
    ctx.game.id,
  )
  // The first trophy as the message's title with our cheer, as on any unlock notice.
  const names = firsts.map((t) => nameFor(user, t))
  const titled =
    welcome !== undefined
      ? `${welcomeLine(user, ctx, welcome)}\n\n${said}`
      : firsts.length
        ? `${names.map((n) => `🏆 **${n}**`).join('\n')}\n\n${markCheer(user, 'first')}\n\n${withoutTitle(said, [...names, ...firsts.map((t) => t.name)])}`
        : said
  const text = [titled, startLists(user, ctx, ongoing, after), after].filter(Boolean).join('\n\n')
  await logTip(user.id, 'start', text, ctx.game.id)
  return text
}

const PHASES = new Intl.ListFormat(Language.PtBR, { type: 'conjunction' })

// Without a guide there is no focus to keep: Nexo then reads the context as before. No phase goes as
// where the player is (focus.ts): only whether the focus was left behind, and a phase these unlocks
// just closed.
function focusPayload(user: User, focus: ReturnType<typeof focusAfter>) {
  if (!focus.trophy && !focus.missable && !focus.completed) return {}
  return {
    focus: {
      behind: focus.behind ?? false,
      // Every phase these unlocks closed, as one name ("Fase 1 e Fase 2"): the prompt is pt-BR.
      completed: focus.completed && PHASES.format(focus.completed),
      trophy: focus.trophy && nameFor(user, focus.trophy),
      detail: focus.trophy && detailFor(user, focus.trophy),
      trick: focus.trick,
      changed: focus.changed,
      missable: focus.missable,
    },
  }
}

/** The notice that closes a sitting: every trophy earned in it, listed by us, then Nexo's short word
 * on the sitting and on what comes next (the server's focus, as on every notice). A platinum in it
 * already had its own notice: no mark and no next trophy then. */
export async function sittingRecap(
  user: User,
  ctx: GameContext,
  trophies: TrophyStatus[],
): Promise<string> {
  const platinum = bringsPlatinum(trophies)
  const mark = platinum ? undefined : progressMark(ctx.trophies, trophies)
  const said = await ask(
    user,
    'tip',
    '/nexo/tip',
    {
      kind: 'recap',
      context: aiContext(ctx, user),
      unlocked: trophies,
      ...(mark ? { mark } : {}),
      ...(platinum ? {} : focusPayload(user, focusAfter(ctx, trophies))),
    },
    undefined,
    ctx.game.id,
  )
  const body = withoutTitle(said, [
    ...trophies.map((t) => t.name),
    ...trophies.map((t) => nameFor(user, t)),
  ])
  const text = [
    recapList(user, ctx, trophies),
    mark ? markCheer(user, mark.kind) : '',
    missableCheer(user, ctx, trophies) ?? '',
    body,
  ]
    .filter(Boolean)
    .join('\n\n')
  await logTip(user.id, 'recap', text, ctx.game.id)
  return text
}

export async function unlockReaction(
  user: User,
  ctx: GameContext,
  unlocked: TrophyStatus[],
  route?: string,
  /** Sent as written after Nexo's words: the stretch's collectibles (watcher.ts). */
  after?: string,
  /** Our own line right under the trophy, before Nexo's words: a missable just earned. */
  relief?: string,
): Promise<string> {
  // The target is the server's, the same the session notice named: Nexo does not pick another.
  // Every notice names the next trophy. When it is only the next chapter's story trophy and the
  // checklist of that chapter follows, the checklist is the guidance: the trophy goes without a trick.
  const target = focusAfter(ctx, unlocked)
  const focus =
    after && storyTrophy(ctx.guide, target.trophy?.name) ? { ...target, trick: undefined } : target
  // The first trophy, halfway, the final stretch or the platinum: the notice marks it.
  const mark = progressMark(ctx.trophies, unlocked)
  const text = await ask(
    user,
    'tip',
    '/nexo/tip',
    {
      kind: 'unlock',
      context: aiContext(ctx, user),
      unlocked,
      ...(mark ? { mark } : {}),
      ...focusPayload(user, focus),
      ...(route ? { route } : {}),
    },
    undefined,
    ctx.game.id,
  )
  // The trophy as the message's title, then Nexo's words: the same first line as a plain notice.
  const body = withoutTitle(text, [
    ...unlocked.map((t) => t.name),
    ...unlocked.map((t) => nameFor(user, t)),
  ])
  // At a mark, our own line opens the message under the trophy (a paragraph of its own, so it does not
  // read as part of the title), and Nexo's words follow it.
  const cheer = [mark ? markCheer(user, mark.kind) : '', relief ?? '']
    .filter(Boolean)
    .map((line) => `\n\n${line}`)
    .join('')
  // The platinum closes with Nexo's invitation to share it; the app shows the button.
  const platinum = bringsPlatinum(unlocked)
  const tail = [after, platinum ? celebrateLine(user) : '']
    .filter(Boolean)
    .map((line) => `\n\n${line}`)
    .join('')
  const titled = `${unlocked.map((t) => `🏆 **${nameFor(user, t)}**`).join('\n')}${cheer}\n\n${body}${tail}`
  await logTip(user.id, platinum ? 'platinum' : 'unlock', titled, ctx.game.id)
  return titled
}

// Nexo sometimes opens with the trophy's name again (a heading or a bold line) though the message
// already has it as its title: drop those leading lines.
export function withoutTitle(text: string, names: string[]): string {
  const plain = (line: string) =>
    line
      .replace(/[#*_🏆]/gu, '')
      .trim()
      .toLowerCase()
  const titles = new Set(names.map(plain))
  const lines = text.split('\n')
  while (lines.length && (titles.has(plain(lines[0])) || !lines[0].trim())) lines.shift()
  return lines.join('\n')
}

// Help for one trophy the player has not earned yet, asked from the trophy list.
export function trophyHelp(user: User, ctx: GameContext, trophy: TrophyStatus): Promise<string> {
  return tagged({ user: user.id, buddyName: user.buddy_name, action: 'chat' }, async () => {
    const text = await ask(
      user,
      'chat',
      '/nexo/trophy-help',
      {
        context: aiContext(ctx, user),
        trophy,
      },
      undefined,
      ctx.game.id,
    )
    // Kept in the conversation so the player can follow up in the chat.
    await appendMessage(
      user.id,
      'user',
      translator(messages, user)('trophyTip', { trophy: trophy.name }),
      ctx.game.id,
    )
    await appendMessage(user.id, 'assistant', text, ctx.game.id)
    await logTip(user.id, 'chat', text, ctx.game.id)
    return text
  })
}

const RESUME_AFTER_HOURS = 6
const HOUR_MS = 3_600_000
const RESUME_MESSAGES = 6

function mentions(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(text)
}

/** The player coming back to a game's conversation after a while, with the trophies they brought
 * up in it, so Nexo can ask how it went. A trophy only listed in an answer is not one the player
 * was after, and a hidden one still locked stays unnamed. Nothing to pick up, nothing is sent. */
export function resumeFrom(
  messages: { role: string; content: string; created_at: string }[],
  trophies: TrophyStatus[],
  now = Date.now(),
) {
  if (!messages.length) return null
  const last = Math.max(...messages.map((m) => new Date(m.created_at).getTime()))
  const hoursAgo = Math.floor((now - last) / HOUR_MS)
  if (hoursAgo < RESUME_AFTER_HOURS) return null
  const said = messages.filter((m) => m.role === 'user').map((m) => m.content)
  const named = trophies.filter(
    (t) => (t.earned || !t.hidden) && said.some((text) => mentions(text, t.name)),
  )
  const earned = named.filter((t) => t.earnedAt && new Date(t.earnedAt).getTime() > last)
  const open = named.filter((t) => !t.earned)
  if (!earned.length && !open.length) return null
  return { hoursAgo, earned: earned.map((t) => t.name), open: open.map((t) => t.name) }
}

/** What the general conversation knows about the player: see playerFacts in routes/chat.ts. */
export interface PlayerFacts {
  platinums: number
  platinumsThisYear: number
  latestPlatinums: string[]
  yearlyGoal: number | null
  inProgress: { name: string; progress: number }[]
  interests: string[]
}

// A question about which trophy to go for now, the easiest in any of the ways players say it: the AI
// service weighs the odds of each one popping in a session from where the player is, and needs the
// journey's facts for it.
const ASKS_WHAT_NOW =
  /mais f[aá]ce?is?|mais r[aá]pid|mais (tranquil|suave|simples)|\bde boa\b|sussa|moleza|pr[oó]xim[oa]s? trof|o que (eu )?(fa[cç]o|pego|jogo)|(fazer|pegar|buscar) agora|por onde (eu )?(come[cç]o|sigo|continuo)|easiest|quickest|next trophy|what (should|do|can) i (do|get|go for)|go for now/i

export const asksWhatNow = (text: string) => ASKS_WHAT_NOW.test(text)

async function replyBody(user: User, text: string, ctx?: GameContext, player?: PlayerFacts) {
  const resume = ctx
    ? resumeFrom(await recentMessages(user.id, RESUME_MESSAGES, ctx.game.id), ctx.trophies)
    : null
  const hook = ctx ? hookFor(user.id, ctx) : null
  const locale = user.locale === 'en' ? 'en' : 'pt-BR'
  // The game's interactive map, when it has one: Nexo sums it up and links to it.
  const map = ctx ? await mapSummary(ctx.game.id, locale).catch(() => null) : null
  // A failed read only costs the answer the odds: Nexo then suggests as before.
  const journey =
    ctx && ctx.owned !== false && asksWhatNow(text)
      ? await planFacts(ctx).catch(() => undefined)
      : undefined
  return {
    text,
    context: ctx ? aiContext(ctx, user) : null,
    ...(map ? { map } : {}),
    locale: user.locale === 'en' ? 'en' : 'pt-BR',
    ...(resume ? { resume } : {}),
    ...(player ? { player } : {}),
    ...(hook ? { hook } : {}),
    ...(journey ? { journey } : {}),
  }
}

export function reply(
  user: User,
  userText: string,
  ctx?: GameContext,
  player?: PlayerFacts,
): Promise<string> {
  // The guide lookup is part of the answer's cost.
  return tagged({ user: user.id, buddyName: user.buddy_name, action: 'chat' }, async () => {
    let text: string
    try {
      text = await ask(user, 'chat', '/nexo/reply', await replyBody(user, userText, ctx, player), {
        text: userText,
        game: ctx?.game.id,
      })
    } catch (e) {
      // A message moderation refused: no answer was made, so nothing is stored.
      if (e instanceof AiError && e.status === 422) return translator(messages, user)('moderated')
      throw e
    }
    await logTip(user.id, 'chat', text, ctx?.game.id)
    return text
  })
}
