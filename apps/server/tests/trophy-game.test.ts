import './env.ts'
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { Readable } from 'node:stream'
import * as gameContext from '../src/game-context.ts'
import * as nexo from '../src/nexo.ts'
import * as psn from '../src/psn.ts'
import * as activity from '../src/repository/activity.ts'
import * as games from '../src/repository/game.ts'
import { CHAT_ROUTES } from '../src/routes/chat.ts'
import { chosenGame, namedTrophy, trophyGame } from '../src/trophy-game.ts'
import * as watcher from '../src/watcher.ts'
import { makeContext, makeGame, makeTitle, makeTrophy, makeUser } from './api-fixtures.ts'

afterEach(() => mock.restore())

// The game being played (a building game), the one the player asked about before (a thriller with
// the trophy "Mergulho") and a third game of their library.
const playing = makeContext({
  game: makeGame({ id: 'game:1', name: 'Blocos de Herói', np_communication_ids: ['NP1'] }),
  title: makeTitle({ npCommunicationId: 'NP1', name: 'Blocos de Herói' }),
  trophies: [makeTrophy({ name: 'Construtor', nameEn: 'Builder' })],
})
const thriller = makeGame({ id: 'game:2', name: 'Chuva Escura', np_communication_ids: ['NP2'] })
const third = makeGame({ id: 'game:3', name: 'Outro Jogo', np_communication_ids: ['NP3'] })
const library = [
  makeTitle({ npCommunicationId: 'NP1', name: 'Blocos de Herói', lastUpdated: '2026-12-04' }),
  makeTitle({ npCommunicationId: 'NP2', name: 'Chuva Escura', lastUpdated: '2026-11-01' }),
  makeTitle({ npCommunicationId: 'NP3', name: 'Outro Jogo', lastUpdated: '2026-10-01' }),
]
const lists: Record<string, string[]> = {
  NP1: ['Construtor'],
  NP2: ['Mergulho', 'Chuva'],
  NP3: ['Corrida'],
}
const message = (game: typeof thriller, content: string, role: 'user' | 'assistant' = 'user') => ({
  id: 'message:1',
  role,
  content,
  game,
  created_at: '2026-11-01T10:00:00Z',
})

let history: ReturnType<typeof spyOn>
beforeEach(() => {
  spyOn(psn, 'catalogTrophies').mockImplementation(async (nps: string[]) => {
    const names = lists[nps[0]]
    return names
      ? {
          np: nps[0],
          platform: 'PS5',
          trophies: names.map((name, id) => makeTrophy({ id, name, nameEn: `${name} EN` })),
        }
      : null
  })
  history = spyOn(activity, 'recentMessages').mockResolvedValue([])
})

const user = makeUser()
const titles = async () => library

test('the chat prefix names the trophy', () => {
  expect(namedTrophy('Sobre o troféu **Mergulho**: não consegui')).toBe('Mergulho')
  expect(namedTrophy('About the trophy **Dive**: still stuck')).toBe('Dive')
  expect(namedTrophy('Dica para o troféu **Mergulho**')).toBe('Mergulho')
  expect(namedTrophy('como faço o Mergulho?')).toBeNull()
})

test('a trophy of the open game stays there, without reading other games', async () => {
  const where = await trophyGame(user, 'Sobre o troféu **Builder**: e agora?', playing, titles)
  expect(where).toEqual({ kind: 'here' })
  expect(psn.catalogTrophies).not.toHaveBeenCalled()
})

test('a trophy of the game talked about before goes to that game, even when another one is being played', async () => {
  history.mockResolvedValue([message(thriller, 'Sobre o troféu **Mergulho**: como faço?')])
  const where = await trophyGame(
    user,
    'Sobre o troféu **Mergulho**: não consegui em 2019 e agora também não',
    playing,
    titles,
  )
  expect(where).toMatchObject({
    kind: 'elsewhere',
    trophy: 'Mergulho',
    home: { name: 'Chuva Escura', title: { npCommunicationId: 'NP2' } },
  })
})

test('the trophy matches by its English name too', async () => {
  const where = await trophyGame(user, 'About the trophy **Mergulho EN**: help', playing, titles)
  expect(where).toMatchObject({ kind: 'elsewhere', home: { name: 'Chuva Escura' } })
})

test('without a conversation about it, the library finds the game', async () => {
  const where = await trophyGame(user, 'Sobre o troféu **Corrida**: dicas?', playing, titles)
  expect(where).toMatchObject({ kind: 'elsewhere', home: { name: 'Outro Jogo' } })
  // The open game's list is never read again.
  expect(psn.catalogTrophies).not.toHaveBeenCalledWith(['NP1'])
})

test('a game outside the library the player talked about is found as a catalog game', async () => {
  const notOwned = makeGame({ id: 'game:9', name: 'Fora', np_communication_ids: ['NP9'] })
  lists.NP9 = ['Voo']
  history.mockResolvedValue([message(notOwned, 'como pega o Voo?')])
  const where = await trophyGame(user, 'Sobre o troféu **Voo**: e agora?', playing, titles)
  expect(where).toMatchObject({ kind: 'elsewhere', home: { name: 'Fora', game: { id: 'game:9' } } })
  delete lists.NP9
})

test('a trophy in several games asks which one', async () => {
  lists.NP3 = ['Corrida', 'Mergulho']
  const where = await trophyGame(user, 'Sobre o troféu **Mergulho**: e agora?', playing, titles)
  expect(where).toMatchObject({ kind: 'ambiguous', trophy: 'Mergulho' })
  expect((where as { homes: { name: string }[] }).homes.map((h) => h.name)).toEqual([
    'Chuva Escura',
    'Outro Jogo',
  ])
  lists.NP3 = ['Corrida']
})

test('in several games, the one whose conversation brought it up wins', async () => {
  lists.NP3 = ['Corrida', 'Mergulho']
  history.mockResolvedValue([
    message(third, 'oi'),
    message(thriller, 'O Mergulho é chato', 'assistant'),
  ])
  const where = await trophyGame(user, 'Sobre o troféu **Mergulho**: e agora?', playing, titles)
  expect(where).toMatchObject({ kind: 'elsewhere', home: { name: 'Chuva Escura' } })
  lists.NP3 = ['Corrida']
})

test('a free question about a trophy follows only a conversation that brought it up', async () => {
  history.mockResolvedValue([message(thriller, 'Sobre o troféu **Mergulho**: como faço?')])
  expect(
    await trophyGame(user, 'e o troféu Mergulho, não consegui de novo', playing, titles),
  ).toMatchObject({ kind: 'elsewhere', trophy: 'Mergulho' })
  // "Chuva" is the thriller's too, but its conversation never named it.
  expect(await trophyGame(user, 'o troféu da chuva é difícil?', playing, titles)).toEqual({
    kind: 'here',
  })
  // Without the word "trophy" nothing is looked up.
  expect(await trophyGame(user, 'e o Mergulho?', playing, titles)).toEqual({ kind: 'here' })
})

test('a trophy no game of the player has stays with the open game', async () => {
  expect(await trophyGame(user, 'Sobre o troféu **Nada**: oi', playing, titles)).toEqual({
    kind: 'here',
  })
})

// The chat route.
async function send(body: Record<string, unknown>) {
  let out: Record<string, unknown> = {}
  const res = {
    setHeader() {},
    writeHead() {
      return res
    },
    end(raw: string) {
      out = JSON.parse(raw)
    },
  }
  await CHAT_ROUTES['POST /api/chat']({
    req: Object.assign(Readable.from([JSON.stringify(body)]), { headers: {} }),
    res,
    me: user,
    titles,
  } as never)
  return out
}

const thrillerCtx = makeContext({
  game: thriller,
  title: library[1],
  trophies: [makeTrophy({ name: 'Mergulho' })],
})

let answer: ReturnType<typeof spyOn>
let append: ReturnType<typeof spyOn>
let setChat: ReturnType<typeof spyOn>
beforeEach(() => {
  answer = spyOn(nexo, 'reply').mockResolvedValue('resposta')
  append = spyOn(activity, 'appendMessage').mockResolvedValue(undefined)
  spyOn(activity, 'logTip').mockResolvedValue(undefined as never)
  spyOn(watcher, 'chatOrCheck').mockResolvedValue(playing)
  spyOn(gameContext, 'getChat').mockReturnValue(playing)
  setChat = spyOn(gameContext, 'setChat').mockResolvedValue(thrillerCtx)
  spyOn(games, 'getGame').mockResolvedValue(thriller)
})

test('the conversation on screen names its game: the answer is about it', async () => {
  const out = await send({ text: 'e agora?', game: 'game:2' })
  expect(setChat).toHaveBeenCalledWith(user, library[1])
  expect(answer.mock.calls[0][2]).toBe(thrillerCtx)
  expect(out.game).toBe('game:2')
})

test('the chat game on screen already: nothing is switched', async () => {
  await send({ text: 'e agora?', game: 'game:1' })
  expect(setChat).not.toHaveBeenCalled()
  expect(answer.mock.calls[0][2]).toBe(playing)
})

test("another game's trophy is answered and kept in that game's conversation", async () => {
  history.mockResolvedValue([message(thriller, 'Sobre o troféu **Mergulho**: como faço?')])
  const out = await send({ text: 'Sobre o troféu **Mergulho**: não consegui', game: 'game:1' })
  expect(setChat).toHaveBeenCalledWith(user, library[1])
  expect(answer.mock.calls[0][2]).toBe(thrillerCtx)
  expect(out.game).toBe('game:2')
  expect(history).toHaveBeenLastCalledWith(user.id, 40, 'game:2')
})

test('a trophy in several games: Nexo asks which, and the model is not called', async () => {
  lists.NP3 = ['Corrida', 'Mergulho']
  const out = await send({ text: 'Sobre o troféu **Mergulho**: e agora?', game: 'game:1' })
  lists.NP3 = ['Corrida']
  expect(answer).not.toHaveBeenCalled()
  expect(out.text).toBe(
    'O troféu **Mergulho** aparece em mais de um jogo seu. De qual deles você está falando?\n\n1. Chuva Escura\n2. Outro Jogo',
  )
  expect(append.mock.calls.map((c: unknown[]) => c[3])).toEqual(['game:1', 'game:1'])
  expect(out.game).toBe('game:1')
})

describe('the reply to "which game?"', () => {
  const question = 'Sobre o troféu **Mergulho**: e agora?'
  const thirdCtx = makeContext({
    game: third,
    title: library[2],
    trophies: [makeTrophy({ name: 'Mergulho' })],
  })
  beforeEach(() => {
    lists.NP3 = ['Corrida', 'Mergulho']
    setChat.mockImplementation(async (_u: unknown, t: { npCommunicationId: string }) =>
      t.npCommunicationId === 'NP3' ? thirdCtx : thrillerCtx,
    )
  })
  afterEach(() => {
    lists.NP3 = ['Corrida']
    // Nothing left waiting for the next test.
    chosenGame(user, '', null)
  })

  for (const said of ['Outro Jogo', 'é o outro jogo!', 'outro', '2']) {
    test(`"${said}" answers the question held back in that game, and the chat moves there`, async () => {
      await send({ text: question, game: 'game:1' })
      expect(answer).not.toHaveBeenCalled()
      const out = await send({ text: said, game: 'game:1' })
      expect(setChat).toHaveBeenCalledWith(user, library[2])
      // The question asked again, not the bare reply, in the chosen game: reply keeps both there.
      expect(answer).toHaveBeenCalledTimes(1)
      expect(answer.mock.calls[0][1]).toBe(question)
      expect(answer.mock.calls[0][2]).toBe(thirdCtx)
      expect(out.text).toBe('resposta')
      expect(out.game).toBe('game:3')
      expect(history).toHaveBeenLastCalledWith(user.id, 40, 'game:3')
    })
  }

  test('a reply that names none of the games is a message of its own, in the same game', async () => {
    await send({ text: question, game: 'game:1' })
    const out = await send({ text: 'deixa pra lá, e o Construtor?', game: 'game:1' })
    expect(setChat).not.toHaveBeenCalled()
    expect(answer.mock.calls[0][1]).toBe('deixa pra lá, e o Construtor?')
    expect(answer.mock.calls[0][2]).toBe(playing)
    expect(out.game).toBe('game:1')
    // The question waited for one reply only.
    await send({ text: 'Outro Jogo', game: 'game:1' })
    expect(answer.mock.calls[1][1]).toBe('Outro Jogo')
  })

  test('an option that does not exist, or a reply in another conversation, picks nothing', async () => {
    await send({ text: question, game: 'game:1' })
    expect(chosenGame(user, '7', 'game:1')).toBeNull()
    await send({ text: question, game: 'game:1' })
    expect(chosenGame(user, 'escura', 'game:2')).toBeNull()
  })
})
