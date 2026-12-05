import { ai } from '../ai.ts'
import { config } from '../config.ts'
import { tagged } from '../costs.ts'
import { isDemo } from '../demo.ts'
import { getChat, getCurrent, setChat, setChatFromCatalog } from '../game-context.ts'
import { json, readBody } from '../http.ts'
import { defineMessages, Language, translator, userLocale } from '../i18n.ts'
import type { library } from '../library.ts'
import { type GameContext, reply } from '../nexo.ts'
import { nextPick } from '../next-pick.ts'
import { shownProgress } from '../progress.ts'
import type { TitleProgress } from '../psn.ts'
import { loadGroups } from '../ranking.ts'
import { allow } from '../rate-limit.ts'
import {
  appendMessage,
  chatThreads,
  type GameCard,
  logTip,
  markNexoNewsRead,
  recentMessages,
} from '../repository/activity.ts'
import { gamesForTitles, getGame, searchCatalog } from '../repository/game.ts'
import { listInterests } from '../repository/interest.ts'
import { listPlatinums } from '../repository/platinum.ts'
import { guideFacts } from '../repository/similar.ts'
import type { User } from '../repository/user.ts'
import { askedWhich, chosenGame, type TrophyHome, trophyGame } from '../trophy-game.ts'
import { chatOrCheck } from '../watcher.ts'
import { type Api, type ApiHandler, currentView } from './api.ts'

// Each game is its own conversation: `?game=game:…` reads that one, `?game=none` the messages
// without a game, and no parameter the current game's.
async function chatMessages({ res, url, me }: Api) {
  const asked = url.searchParams.get('game')
  const game =
    asked === 'none' ? null : asked?.startsWith('game:') ? asked : (getChat(me)?.game.id ?? null)
  // Opening the conversation is seeing what Nexo left there while the player was away.
  await markNexoNewsRead(me.id, game)
  return json(res, 200, await recentMessages(me.id, 40, game))
}

const messages = defineMessages({
  [Language.PtBR]: {
    firstStep: '**Primeiro passo:** {step}',
    whichGame:
      'O troféu **{trophy}** aparece em mais de um jogo seu. De qual deles você está falando?\n\n{games}',
  },
  [Language.En]: {
    firstStep: '**First step:** {step}',
    whichGame:
      'The trophy **{trophy}** is in more than one of your games. Which one do you mean?\n\n{games}',
  },
})

// The player asking what game to go for next, in their words: it gets the real recommendation, with
// the game's card, instead of an answer the chat could only write from the game it is about. Only
// when the question asks for a game: "qual desses é mais fácil de jogar?" or "qual missão jogar
// primeiro?" are about what is on screen or in the conversation, and go to Nexo.
const ASKS_PICK =
  /\b(o que|qual jogo|que jogo)\b.*\b(platinar|jogar)\b|\bproxima platina\b|\bwhat (game|should i|to)\b.*\b(platinum|play)\b|\b(which|next) (game|platinum)\b/
const asksNextPick = (text: string) =>
  !text.includes('**') &&
  ASKS_PICK.test(
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase(),
  )

// Nexo's normal recommendation, charged and recorded as one: among the saved games, or any game
// when there is none to choose from. It is not about the open game, so it goes to the general
// conversation. Null when nothing can be picked, and the chat answers instead.
async function pickAnswer(me: User, text: string, titles: Api['titles']) {
  const library = await titles()
  const locale = userLocale(me)
  const pick =
    (await nextPick(me, library, locale, { scope: 'interests' })) ??
    (await nextPick(me, library, locale, { scope: 'any' }))
  if (!pick) return null
  const [full, facts] = await Promise.all([getGame(pick.game.id), guideFacts([pick.game.id])])
  const own = full?.np_communication_ids?.length
    ? library.find((t) => full.np_communication_ids.includes(t.npCommunicationId))
    : undefined
  const card: GameCard = {
    kind: 'game',
    game: pick.game.id,
    name: pick.game.name,
    coverUrl: full?.cover_url ?? pick.game.cover_url ?? null,
    artUrl: full?.art_url ?? null,
    difficulty: facts[0]?.difficulty || null,
    hours: facts[0]?.hours || null,
    progress: own ? own.progress : null,
  }
  const t = translator(messages, me)
  const answer = [pick.why, pick.firstStep ? t('firstStep', { step: pick.firstStep }) : '']
    .filter(Boolean)
    .join('\n\n')
  await appendMessage(me.id, 'user', text)
  await appendMessage(me.id, 'assistant', answer, undefined, card)
  await logTip(me.id, 'chat', answer)
  return answer
}

// What the general conversation knows about the player, with no game open. Facts only: the words
// are the AI service's.
async function playerFacts(me: User, titles: Api['titles']) {
  const year = new Date().getFullYear()
  const [library, platinums, interests] = await Promise.all([
    titles(),
    listPlatinums(me.id),
    listInterests(me.id, year),
  ])
  return {
    platinums: platinums.length,
    platinumsThisYear: platinums.filter((p) => new Date(p.earned_at).getFullYear() === year).length,
    latestPlatinums: platinums.slice(0, 5).map((p) => p.game?.name ?? p.trophy_name),
    yearlyGoal: me.goal_targets?.[String(year)] ?? null,
    inProgress: library
      .filter(
        (t) => t.progress > 0 && t.earnedByType.platinum === 0 && t.definedByType.platinum > 0,
      )
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 8)
      .map((t) => ({ name: t.name, progress: t.progress })),
    interests: interests.slice(0, 8).flatMap((i) => (i.game?.name ? [i.game.name] : [])),
  }
}

async function chatSend({ req, res, me, titles }: Api) {
  const { text, general, game } = await readBody(req)
  if (typeof text !== 'string' || !text.trim()) return json(res, 400, { error: 'text required' })
  const question = text.trim().slice(0, config.chat.maxChars)
  const picked = asksNextPick(question) ? await pickAnswer(me, question, titles) : null
  if (picked)
    return json(res, 200, {
      text: picked,
      general: true,
      messages: await recentMessages(me.id, 40, null),
    })
  if (general === true) {
    const response = await reply(me, question, undefined, await playerFacts(me, titles))
    return json(res, 200, {
      text: response,
      general: true,
      messages: await recentMessages(me.id, 40, null),
    })
  }
  return json(res, 200, await gameAnswer(me, question, await chatGame(me, game, titles), titles))
}

// A message in a game's conversation. A trophy in several of the player's games: Nexo asks which
// one before answering, and a reply naming one of them (its number, name or a clear part of it)
// gets the question it held back answered in that game. A trophy of another game: the question is answered and kept in that game's
// conversation, which becomes the chat's game.
async function gameAnswer(
  me: User,
  question: string,
  ctx: GameContext | undefined,
  titles: Api['titles'],
) {
  const chosen = isDemo(me) ? null : chosenGame(me, question, ctx?.game.id ?? null)
  if (chosen) return answerIn(me, chosen.question, chosen.home, ctx, titles)
  const where = isDemo(me)
    ? ({ kind: 'here' } as const)
    : await trophyGame(me, question, ctx, titles)
  if (where.kind === 'ambiguous') {
    const answer = translator(messages, me)('whichGame', {
      trophy: where.trophy,
      games: where.homes.map((h, i) => `${i + 1}. ${h.name}`).join('\n'),
    })
    await appendMessage(me.id, 'user', question, ctx?.game.id)
    await appendMessage(me.id, 'assistant', answer, ctx?.game.id)
    await logTip(me.id, 'chat', answer, ctx?.game.id)
    askedWhich(me, question, where.homes, ctx?.game.id ?? null)
    return {
      text: answer,
      game: ctx?.game.id ?? null,
      messages: await recentMessages(me.id, 40, ctx?.game.id ?? null),
    }
  }
  if (where.kind === 'elsewhere') return answerIn(me, question, where.home, ctx, titles)
  return answerWith(me, question, ctx)
}

// The question answered in the game the trophy belongs to, which becomes the chat's game: the
// question and the answer are kept in that game's conversation. The conversation on screen when
// that game cannot be opened.
async function answerIn(
  me: User,
  question: string,
  home: TrophyHome,
  ctx: GameContext | undefined,
  titles: Api['titles'],
) {
  const moved = await chatOn(
    me,
    home.title ? { np: home.title.npCommunicationId } : { game: home.game?.id },
    await titles(),
  )
  return answerWith(me, question, typeof moved === 'string' ? ctx : moved)
}

async function answerWith(me: User, question: string, ctx: GameContext | undefined) {
  const text = await reply(me, question, ctx)
  return {
    text,
    game: ctx?.game.id ?? null,
    messages: await recentMessages(me.id, 40, ctx?.game.id ?? null),
  }
}

// The game the message was written in: the conversation on the player's screen names it, and it
// wins over the chat's game on the server, which may have moved since (a new game on PSN brings
// the chat back to it). Without one, the chat's game, freshened.
async function chatGame(me: User, game: unknown, titles: Api['titles']) {
  if (typeof game !== 'string' || !game.startsWith('game:') || getChat(me)?.game.id === game)
    return chatOrCheck(me)
  const ctx = isDemo(me) ? 'missing' : await chatOn(me, { game }, await titles())
  return typeof ctx === 'string' ? chatOrCheck(me) : ctx
}

// The chat's mic: the recorded question becomes text in the box, for the player to read and send.
// The model is told the names it will hear (Nexo, the game, its trophies, missing ones first),
// which a phone's or a browser's own recognizer spells by ear.
const MAX_AUDIO_BODY = 2_000_000
const VOICE_WORDS = 80
const VOICE_PER_HOUR = 60

async function transcribe({ req, res, me }: Api) {
  if (isDemo(me)) return json(res, 403, { error: 'demo' })
  if (!allow(`voice|${me.id}`, VOICE_PER_HOUR, 60 * 60_000))
    return json(res, 429, { error: 'too many recordings' })
  const { audio, mime } = await readBody(req, MAX_AUDIO_BODY)
  if (typeof audio !== 'string' || !audio || typeof mime !== 'string')
    return json(res, 400, { error: 'audio required' })
  const ctx = getChat(me)
  const trophies = [...(ctx?.trophies ?? [])].sort((a, b) => Number(a.earned) - Number(b.earned))
  const words = [
    // The words the player may say: the buddy's name first.
    me.buddy_name || 'Nexo',
    ...(ctx ? [ctx.game.name] : []),
    ...trophies.map((t) => (me.locale === 'en' ? (t.nameEn ?? t.name) : t.name)),
  ].slice(0, VOICE_WORDS)
  const { text } = await tagged(
    { user: me.id, buddyName: me.buddy_name, action: 'transcribe' },
    () =>
      ai<{ text: string }>('/voice/transcribe', {
        audio,
        mime,
        locale: me.locale === 'en' ? 'en' : 'pt-BR',
        words,
      }),
  )
  return json(res, 200, { text })
}

// The chat's game, as /game in Telegram: the player's own titles, searched by name, and the
// switch, which loads that game's context for the chat and the notices alike.
async function librarySearch({ res, url, me, titles }: Api) {
  if (isDemo(me) && url.searchParams.get('scope') !== 'owned') return json(res, 200, [])
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase()
  const current = getChat(me)?.title.npCommunicationId
  const own = await titles()
  // The Games page is the personal PSN library, not the chat's mixed catalog search.
  if (url.searchParams.get('scope') === 'owned') {
    const size = 12
    const hits = own.filter((ti) => ti.name.toLowerCase().includes(q))
    const requested = Number(url.searchParams.get('page') ?? 1)
    const page = Math.min(
      Number.isSafeInteger(requested) && requested > 0 ? requested : 1,
      Math.max(1, Math.ceil(hits.length / size)),
    )
    const visible = hits.slice((page - 1) * size, page * size)
    const art = await gamesForTitles(visible, false)
    const playing = getCurrent(me)?.title.npCommunicationId
    return json(res, 200, {
      items: await Promise.all(
        visible.map(async (ti) => {
          const groups = await loadGroups(ti, me)
          const { earned, total, progress } = shownProgress(me, ti, groups)
          return {
            np: ti.npCommunicationId,
            name: ti.name,
            platform: ti.platform,
            icon: ti.iconUrl,
            cover: art.get(ti.npCommunicationId)?.cover_url ?? null,
            art: art.get(ti.npCommunicationId)?.art_url ?? null,
            progress,
            earned,
            total,
            progressScope: !groups ? 'psn' : me.include_dlc_progress && groups.dlc ? 'all' : 'base',
            platinum: ti.earnedByType.platinum > 0,
            current: ti.npCommunicationId === playing,
            owned: true,
          }
        }),
      ),
      total: hits.length,
      page,
      size,
    })
  }
  const hits = own.filter((ti) => ti.name.toLowerCase().includes(q)).slice(0, 8)
  const mine = await Promise.all(
    hits.map(async (ti) => ({
      np: ti.npCommunicationId,
      name: ti.name,
      platform: ti.platform,
      icon: ti.iconUrl,
      progress: shownProgress(me, ti, await loadGroups(ti, me)).progress,
      current: ti.npCommunicationId === current,
      owned: true,
    })),
  )
  const others = q.length < 2 || mine.length >= 8 ? [] : await notOwned(me, q, own, 8 - mine.length)
  return json(res, 200, [...mine, ...others])
}

// Then games outside the library, to talk about one before buying it.
async function notOwned(
  me: User,
  q: string,
  own: Awaited<ReturnType<typeof library>>,
  room: number,
) {
  const owned = new Set(own.map((ti) => ti.npCommunicationId))
  const currentGame = getChat(me)?.game.id
  return (await searchCatalog(q))
    .filter((g) => g.np_communication_ids?.length)
    .filter((g) => !g.np_communication_ids.some((np) => owned.has(np)))
    .slice(0, room)
    .map((g) => ({
      game: g.id,
      name: g.name,
      platform: g.platforms?.[0] ?? '',
      icon: g.cover_url ?? null,
      progress: null,
      current: g.id === currentGame,
      owned: false,
    }))
}

// Makes a game the chat's game: the player's own title when they have one (by its PSN list or a
// catalog game they own after all), else the catalog game with nothing earned. 'missing' when
// neither exists, 'no list' when the catalog game has no trophy list.
async function chatOn(
  me: User,
  { np, game }: { np?: unknown; game?: unknown },
  own: TitleProgress[],
): Promise<GameContext | 'missing' | 'no list'> {
  const found =
    typeof game === 'string' && game.startsWith('game:') ? await getGame(game) : undefined
  const hit = own.find(
    (ti) =>
      ti.npCommunicationId === np || found?.np_communication_ids?.includes(ti.npCommunicationId),
  )
  if (hit) return setChat(me, hit)
  if (!found) return 'missing'
  return (await setChatFromCatalog(me, found)) ?? 'no list'
}

async function switchCurrent({ req, res, me, titles }: Api) {
  if (isDemo(me)) return json(res, 403, { error: 'demo' })
  const { np, game } = await readBody(req)
  const ctx = await chatOn(me, { np, game }, await titles())
  if (ctx === 'missing') return json(res, 404, { error: 'title not found' })
  if (ctx === 'no list') return json(res, 404, { error: 'no trophy list' })
  return json(res, 200, { current: (await currentView(me, ctx)) ?? null })
}

// The chat with Nexo and the game it talks about.
export const CHAT_ROUTES: Record<string, ApiHandler> = {
  'GET /api/chat': chatMessages,
  'GET /api/chat/threads': async ({ res, me }) => json(res, 200, await chatThreads(me.id)),
  'POST /api/chat': chatSend,
  'POST /api/chat/transcribe': transcribe,
  'GET /api/library': librarySearch,
  'POST /api/current': switchCurrent,
}
