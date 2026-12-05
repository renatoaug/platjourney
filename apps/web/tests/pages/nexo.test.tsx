import { afterEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { SAMPLE_DATA, SAMPLE_ME } from '../../src/app/app-state'
import type { ChatMessage } from '../../src/components/chat/chat'
import { Loaded } from '../../src/components/chat/chat.stories'
import { current } from '../../src/fixtures'
import type { CurrentGame } from '../../src/lib/types'
import { Nexo } from '../../src/pages/nexo'
import { MODEL_WORK_DONE } from '../../src/plugins'
import { gone, mockApi, never, renderApp, reply } from '../support/web'

afterEach(() => mock.restore())

const messages = Loaded.args?.chat as ChatMessage[]
const log = () => screen.getByRole('log', { name: 'Conversa com o Nexo' })

function type(text: string) {
  fireEvent.change(screen.getByRole('combobox', { name: 'Mensagem para Nexo' }), {
    target: { value: text },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
}

test('loads the conversation once and keeps it in the cache', async () => {
  const cache: Record<string, unknown> = {}
  const calls = mockApi({ '/api/chat': messages })
  const { unmount } = renderApp(<Nexo />, { value: { cache } })
  expect(await within(log()).findByText('E depois disso?')).toBeTruthy()
  unmount()
  renderApp(<Nexo />, { value: { cache } })
  expect(within(log()).getByText('E depois disso?')).toBeTruthy()
  expect(calls.filter((c) => c.path.startsWith('/api/chat?'))).toHaveLength(1)
})

test('the subtitle names the current game', () => {
  mockApi({ '/api/chat': never })
  const { unmount } = renderApp(<Nexo />, {
    value: { data: { ...SAMPLE_DATA, current: current as unknown as CurrentGame } },
  })
  expect(screen.getByText('DAYS GONE · 26%')).toBeTruthy()
  unmount()
  const second = renderApp(<Nexo />)
  expect(screen.getByText('Suas platinas, metas e próximos jogos.')).toBeTruthy()
  second.unmount()
  renderApp(<Nexo />, { value: { data: null } })
  expect(screen.getByText('Um passo mais perto da platina.')).toBeTruthy()
})

test('a failed load says so', async () => {
  mockApi({ '/api/chat': reply(500) })
  renderApp(<Nexo />)
  expect(await screen.findByRole('alert')).toBeTruthy()
})

test('sending shows the message at once and then the whole conversation back', async () => {
  const done = mock()
  window.addEventListener(MODEL_WORK_DONE, done)
  const calls = mockApi({
    'GET /api/chat': [],
    'POST /api/chat': ({ body }) => ({
      messages: [
        { role: 'user', content: (body as { text: string }).text },
        { role: 'assistant', content: 'Siga com as hordas.' },
      ],
    }),
  })
  renderApp(<Nexo />)
  await waitFor(() => expect(calls.some((c) => c.path.startsWith('/api/chat?'))).toBe(true))
  type('E agora?')
  expect(within(log()).getByText('E agora?')).toBeTruthy()
  expect(await within(log()).findByText('Siga com as hordas.')).toBeTruthy()
  expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ text: 'E agora?', general: true })
  expect(document.querySelector('.nexo-chat-heading .nexo-hero.received')).toBeTruthy()
  expect(done).toHaveBeenCalled()
  window.removeEventListener(MODEL_WORK_DONE, done)
})

test('an answer without the conversation is appended', async () => {
  mockApi({ 'GET /api/chat': [], 'POST /api/chat': { text: 'Resposta curta.' } })
  renderApp(<Nexo />)
  await settle()
  type('oi')
  expect(await within(log()).findByText('Resposta curta.')).toBeTruthy()
})

test('an error from the service is shown as the answer', async () => {
  mockApi({ 'GET /api/chat': [], 'POST /api/chat': { error: 'Sem guia ainda.' } })
  renderApp(<Nexo />)
  await settle()
  type('oi')
  expect(await within(log()).findByText('Sem guia ainda.')).toBeTruthy()
})

test('a failed send keeps the message and warns', async () => {
  mockApi({ 'GET /api/chat': [], 'POST /api/chat': reply(500) })
  renderApp(<Nexo />)
  await settle()
  type('oi')
  await waitFor(() =>
    expect(screen.getByRole('alert').textContent).toContain('Não conseguimos falar com o Nexo.'),
  )
  expect(within(log()).getByText('oi')).toBeTruthy()
})

test('a refusal: only its toast', async () => {
  mockApi({ 'GET /api/chat': [], 'POST /api/chat': reply(402) })
  renderApp(<Nexo />)
  await settle()
  type('oi')
  await waitFor(() =>
    expect(screen.getByRole('alert').textContent).toContain('Isso não está disponível agora.'),
  )
})

test('an answer still in flight blocks a second send, even after coming back', async () => {
  const cache: Record<string, unknown> = { chats: { none: [] }, chatThreads: [], chatSending: true }
  const calls = mockApi({})
  renderApp(<Nexo />, { value: { cache } })
  expect(screen.getByRole('button', { name: 'Enviar' }).hasAttribute('disabled')).toBe(true)
  fireEvent.submit(document.getElementById('chat-form') as HTMLFormElement)
  expect(calls).toHaveLength(0)
})

// Lets pending effects and requests settle.
async function settle() {
  await waitFor(() =>
    expect(screen.queryByLabelText('Nexo está preparando uma resposta')).toBeNull(),
  )
  await new Promise((r) => setTimeout(r, 0))
}

test('a link naming a game opens the chat on it, once, and clears the address', async () => {
  const calls = mockApi({ '/api/chat': messages, 'POST /api/current': { current: null } })
  renderApp(<Nexo />, {
    path: '/nexo?game=NPWR99999_00&name=Jogo%20Exemplo',
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: current as unknown as CurrentGame } },
  })
  await waitFor(() =>
    expect(calls.find((c) => c.path === '/api/current')?.body).toEqual({ np: 'NPWR99999_00' }),
  )
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/nexo'))
  expect(calls.filter((c) => c.path === '/api/current')).toHaveLength(1)
})

test('a trophy tip link attaches the trophy to the box', async () => {
  const calls = mockApi({ '/api/chat': messages, 'POST /api/current': { current: null } })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, {
    path: '/nexo?game=NPWR99999_00&name=Jogo%20Exemplo&trophy=Mestre',
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  await waitFor(() => expect(calls.some((c) => c.path === '/api/current')).toBe(true))
  expect(await screen.findByText('Mestre')).toBeTruthy()
  expect(screen.getByLabelText('Mensagem para Nexo').getAttribute('placeholder')).toBe(
    'Pergunte sobre o troféu…',
  )
})

test('a question a link brings is sent once, with its trophy', async () => {
  const calls = mockApi({ 'GET /api/chat': messages, 'POST /api/chat': { text: 'No capítulo 3.' } })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, {
    path: `/nexo?game=${game.np}&trophy=Mestre&ask=how`,
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  await waitFor(() =>
    expect(calls.filter((c) => c.method === 'POST' && c.path === '/api/chat')).toHaveLength(1),
  )
  const sent = calls.find((c) => c.method === 'POST' && c.path === '/api/chat')
  expect(sent?.body).toEqual({
    text: 'Sobre o troféu **Mestre**: Como pegar?',
    game: game.game.id,
  })
  expect(await screen.findByText('No capítulo 3.')).toBeTruthy()
  expect(calls.filter((c) => c.method === 'POST' && c.path === '/api/chat')).toHaveLength(1)
})

test('a guide part is asked about by name, and an unknown question is not sent', async () => {
  const calls = mockApi({ 'GET /api/chat': messages, 'POST /api/chat': { text: 'Claro.' } })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, {
    path: `/nexo?game=${game.np}&ask=explain&part=O%20por%C3%A3o`,
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true))
  expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
    text: 'Me explica esta parte do guia, sem spoiler: O porão',
    game: game.game.id,
  })
})

test('a question names the game of the conversation on screen, not the one being played', async () => {
  const calls = mockApi({ 'GET /api/chat': messages, 'POST /api/chat': { text: 'Claro.' } })
  const game = current as unknown as CurrentGame
  const other = {
    ...game,
    name: 'Jogo Antigo',
    np: 'NPWR00003_00',
    game: { ...game.game, id: 'game:3' },
  }
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game, chat: other } } })
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  type('Sobre o troféu **Mestre**: não consegui ainda')
  await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true))
  expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
    text: 'Sobre o troféu **Mestre**: não consegui ainda',
    game: 'game:3',
  })
})

test('an answer kept with another game moves the chat to that game', async () => {
  const loadState = mock(async () => {})
  const cache: Record<string, unknown> = {}
  const game = current as unknown as CurrentGame
  mockApi({
    'GET /api/chat': messages,
    'POST /api/chat': ({ body }) => ({
      text: 'No capítulo 3.',
      game: 'game:7',
      messages: [
        { role: 'user', content: (body as { text: string }).text },
        { role: 'assistant', content: 'No capítulo 3.' },
      ],
    }),
  })
  renderApp(<Nexo />, {
    value: { cache, loadState, data: { ...SAMPLE_DATA, current: game } },
  })
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  type('Sobre o troféu **Mestre**: e agora?')
  await waitFor(() => expect(loadState).toHaveBeenCalled())
  const chats = cache.chats as Record<string, ChatMessage[]>
  expect(chats['game:7'].map((m) => m.content)).toEqual([
    'Sobre o troféu **Mestre**: e agora?',
    'No capítulo 3.',
  ])
  // The question left the conversation it was typed in.
  expect(chats[game.game.id].some((m) => m.content.includes('Mestre'))).toBe(false)
})

test('a link whose game does not open drops its trophy and question', async () => {
  const calls = mockApi({
    'GET /api/chat': messages,
    'POST /api/current': reply(500),
    'POST /api/chat': { text: 'nunca' },
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, {
    path: '/nexo?game=NPWR99999_00&name=Jogo%20Exemplo&trophy=Mestre&ask=how',
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  expect(await screen.findByText('Não consegui trocar o jogo. Tenta de novo.')).toBeTruthy()
  await new Promise((r) => setTimeout(r, 0))
  expect(screen.queryByText('Mestre')).toBeNull()
  expect(calls.some((c) => c.method === 'POST' && c.path === '/api/chat')).toBe(false)
})

test('a link with a question the app does not know sends nothing', async () => {
  const calls = mockApi({ 'GET /api/chat': messages })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, {
    path: `/nexo?game=${game.np}&ask=whatever`,
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  expect(calls.some((c) => c.method === 'POST')).toBe(false)
})

test('another game keeps its selector without the removed current-game notice', async () => {
  mockApi({ '/api/chat': messages })
  const game = current as unknown as CurrentGame
  const other = {
    ...game,
    name: 'Far Cry 3',
    np: 'NPWR00003_00',
    game: { ...game.game, id: 'game:3' },
  }
  renderApp(<Nexo />, {
    path: '/nexo',
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game, chat: other } },
  })
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  expect(screen.queryByText(new RegExp(`Seu jogo atual continua ${game.name}`))).toBeNull()
  expect(screen.getByRole('button', { name: /Far Cry 3.*Trocar o jogo da conversa/ })).toBeTruthy()
})

test('a link naming the game already in the chat does not switch', async () => {
  const calls = mockApi({ '/api/chat': messages })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, {
    path: `/nexo?game=${game.np}`,
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/nexo'))
  expect(calls.some((c) => c.path === '/api/current')).toBe(false)
})

const thread = (over: Record<string, unknown>) => ({
  game: 'game:1',
  np: 'NPWR00001_00',
  name: 'Jogo Exemplo',
  cover_url: null,
  messages: 3,
  last_at: '2026-01-01T10:00:00Z',
  last_question: 'Onde fica o baú?',
  ...over,
})

test('each game is its own conversation, listed beside the chat with its last question', async () => {
  const calls = mockApi({
    '/api/chat/threads': [
      thread({}),
      thread({ game: null, np: null, name: null, last_question: null }),
    ],
    '/api/chat': messages,
  })
  renderApp(<Nexo />)
  const list = await screen.findByRole('complementary', { name: 'Conversas' })
  expect(within(list).getByText('Jogo Exemplo')).toBeTruthy()
  expect(within(list).getByText('Onde fica o baú?')).toBeTruthy()
  expect(within(list).getByText('Geral')).toBeTruthy()
  expect(calls.find((c) => c.path.startsWith('/api/chat?'))?.path).toBe('/api/chat?game=none')
})

test('the conversations sheet dismisses outside and on Escape without losing a draft', async () => {
  const calls = mockApi({ '/api/chat/threads': [thread({})], '/api/chat': [] })
  renderApp(<Nexo />)
  const toggle = await screen.findByRole('button', { name: 'Conversas' })
  const input = await screen.findByRole('combobox', { name: 'Mensagem para Nexo' })
  fireEvent.change(input, { target: { value: 'Rascunho de teste' } })
  const panel = screen.getByRole('complementary', { name: 'Conversas' })
  toggle.focus()
  fireEvent.click(toggle)
  expect(panel.classList.contains('open')).toBe(true)
  fireEvent.pointerDown(within(panel).getByText('Jogo Exemplo'))
  expect(panel.classList.contains('open')).toBe(true)
  fireEvent.pointerDown(input)
  expect(panel.classList.contains('open')).toBe(false)
  expect((input as HTMLTextAreaElement).value).toBe('Rascunho de teste')
  toggle.focus()
  fireEvent.click(toggle)
  expect(panel.classList.contains('open')).toBe(true)
  fireEvent.keyDown(document.activeElement ?? document, { key: 'Escape' })
  expect(panel.classList.contains('open')).toBe(false)
  expect(document.activeElement).toBe(toggle)
  expect((input as HTMLTextAreaElement).value).toBe('Rascunho de teste')
  expect(calls.some((call) => call.method === 'POST')).toBe(false)
})

test('a conversation of another game in the library switches the chat to that game', async () => {
  const calls = mockApi({
    '/api/chat/threads': [thread({})],
    '/api/chat': messages,
    'POST /api/current': { current: null },
  })
  renderApp(<Nexo />)
  fireEvent.click(await screen.findByRole('button', { name: /Jogo Exemplo/ }))
  await waitFor(() =>
    expect(calls.find((c) => c.path === '/api/current')?.body).toEqual({ np: 'NPWR00001_00' }),
  )
})

test('a conversation about a game outside the library switches by the game', async () => {
  const calls = mockApi({
    '/api/chat/threads': [thread({ np: null, name: 'Jogo Antigo' })],
    '/api/chat': messages,
    'POST /api/current': { current: null },
  })
  renderApp(<Nexo />)
  fireEvent.click(await screen.findByRole('button', { name: /Jogo Antigo/ }))
  await waitFor(() =>
    expect(calls.find((c) => c.path === '/api/current')?.body).toEqual({ game: 'game:1' }),
  )
})

test('the general conversation stays open to write, without leaving the game', async () => {
  const calls = mockApi({
    '/api/chat/threads': [
      thread({}),
      thread({ game: null, np: null, name: null, last_question: null }),
    ],
    '/api/chat': messages,
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game } } })
  fireEvent.click(await screen.findByRole('button', { name: /Geral/ }))
  expect(await screen.findByText('Suas platinas, metas e próximos jogos.')).toBeTruthy()
  await waitFor(() => expect(calls.some((c) => c.path === '/api/chat?game=none')).toBe(true))
  expect(screen.getByRole('combobox', { name: 'Mensagem para Nexo' })).toBeTruthy()
})

test('a message in the general conversation is sent as general', async () => {
  const calls = mockApi({
    '/api/chat/threads': [thread({ game: null, np: null })],
    '/api/chat': [],
    'POST /api/chat': {
      text: 'Faltam 7.',
      general: true,
      messages: [
        { role: 'user', content: 'minha meta?' },
        { role: 'assistant', content: 'Faltam 7.' },
      ],
    },
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game } } })
  fireEvent.click(await screen.findByRole('button', { name: /Geral/ }))
  await screen.findByText('Suas platinas, metas e próximos jogos.')
  type('minha meta?')
  await within(log()).findByText('Faltam 7.')
  expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
    text: 'minha meta?',
    general: true,
  })
})

test('what to platinum next, asked in a game, opens in the general conversation', async () => {
  mockApi({
    '/api/chat/threads': [thread({ game: null, np: null })],
    '/api/chat': messages,
    'POST /api/chat': {
      text: 'Vai de Stray.',
      general: true,
      messages: [
        { role: 'user', content: 'o que platinar agora?' },
        { role: 'assistant', content: 'Vai de Stray.' },
      ],
    },
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game } } })
  await within(log()).findByText('E depois disso?')
  type('o que platinar agora?')
  await within(log()).findByText('Vai de Stray.')
  expect(screen.getByText('Suas platinas, metas e próximos jogos.')).toBeTruthy()
  expect(within(log()).queryByText('E depois disso?')).toBeNull()
})

test('without any conversation the list still offers the general one', async () => {
  mockApi({ '/api/chat/threads': [], '/api/chat': [] })
  renderApp(<Nexo />)
  expect(await screen.findByRole('button', { name: /Geral/ })).toBeTruthy()
  expect(await screen.findByRole('button', { name: 'O que platinar agora?' })).toBeTruthy()
})

test('a game outside the library says the conversation is before buying it', () => {
  mockApi({ '/api/chat': never, '/api/chat/threads': [] })
  renderApp(<Nexo />, {
    value: {
      data: { ...SAMPLE_DATA, current: { ...(current as unknown as CurrentGame), owned: false } },
    },
  })
  expect(screen.getByText('Falando sobre DAYS GONE.')).toBeTruthy()
})

test('switching the game clears the conversation and shows the skeleton until the new one loads', async () => {
  mockApi({
    '/api/chat/threads': [
      thread({}),
      thread({ game: 'game:2', np: 'NPWR00002_00', name: 'Outro Jogo' }),
    ],
    '/api/chat': messages,
    'POST /api/current': never,
  })
  renderApp(<Nexo />)
  expect(await within(log()).findByText('E depois disso?')).toBeTruthy()
  fireEvent.click(await screen.findByRole('button', { name: /Outro Jogo/ }))
  await gone(() => within(log()).queryByText('E depois disso?'))
})

test("the chat's game without a conversation shows on top as a new conversation", async () => {
  mockApi({
    '/api/chat/threads': [thread({ game: 'game:2', name: 'Outro Jogo' })],
    '/api/chat': [],
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game } } })
  const list = await screen.findByRole('complementary', { name: 'Conversas' })
  const items = within(list).getAllByRole('listitem')
  expect(items[0].textContent).toContain('Geral')
  expect(items[1].textContent).toContain(game.name)
  expect(items[1].textContent).toContain('Nova conversa')
  expect(within(items[1]).getByRole('button').getAttribute('aria-current')).toBe('true')
})

test('opening Nexo from a game page never flashes the previous game conversation', async () => {
  const game = current as unknown as CurrentGame
  const cache: Record<string, unknown> = {
    chats: { [game.game.id]: messages },
    chatThreads: [],
  }
  mockApi({ '/api/chat': never, 'POST /api/current': never })
  renderApp(<Nexo />, {
    path: '/nexo?game=game%3A77&name=Jogo%20Novo',
    route: '/nexo',
    value: { cache, data: { ...SAMPLE_DATA, current: game } },
  })
  expect(within(log()).queryByText('E depois disso?')).toBeNull()
  expect(screen.getByText('Trocando para Jogo Novo…')).toBeTruthy()
})

test('switching away from a draft drops it at once and marks the game being opened', async () => {
  mockApi({
    '/api/chat/threads': [thread({ game: 'game:2', np: 'NPWR00002_00', name: 'Outro Jogo' })],
    '/api/chat': [],
    'POST /api/current': never,
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game } } })
  const list = await screen.findByRole('complementary', { name: 'Conversas' })
  expect(within(list).getByText('Nova conversa')).toBeTruthy()
  fireEvent.click(within(list).getByRole('button', { name: /Outro Jogo/ }))
  await gone(() => within(list).queryByText('Nova conversa'))
  expect(
    within(list)
      .getByRole('button', { name: /Outro Jogo/ })
      .getAttribute('aria-current'),
  ).toBe('true')
})

test('contextual chat subtitle follows the saved DLC preference', () => {
  mockApi({ '/api/chat': [], '/api/chat/threads': [] })
  renderApp(<Nexo />, {
    value: {
      data: { ...SAMPLE_DATA, current: current as unknown as CurrentGame },
      me: { ...SAMPLE_ME, includeDlcProgress: true },
    },
  })
  expect(screen.getByText('DAYS GONE · 20%')).toBeTruthy()
})

const mascot = () => document.querySelector('.nexo-chat-heading .nexo-avatar')
const reacted = () => document.querySelector('.nexo-chat-heading .nexo-hero.received')

test('new replies react once, while typing and rerenders keep the same mascot instance', async () => {
  mockApi({
    'GET /api/chat': messages,
    'POST /api/chat': { text: 'Continue pelo caminho seguro.' },
  })
  renderApp(<Nexo />)
  await within(log()).findByText('E depois disso?')
  expect(reacted()).toBeNull()
  expect(mascot()?.getAttribute('src')).toStartWith('/buddies/nexo/')
  const initial = mascot()
  type('Qual caminho?')
  await within(log()).findByText('Continue pelo caminho seguro.')
  expect(reacted()).toBeTruthy()
  await gone(() => screen.queryByLabelText('Nexo está preparando uma resposta'))
  const firstReply = mascot()
  expect(firstReply).not.toBe(initial)
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Outra pergunta' } })
  expect(mascot()).toBe(firstReply)
  type('E depois?')
  await waitFor(() => expect(mascot() !== firstReply).toBe(true))
  expect(within(log()).getAllByText('Continue pelo caminho seguro.')).toHaveLength(2)
})

test('history and cached remounts do not replay a reply reaction', async () => {
  const cache: Record<string, unknown> = {}
  mockApi({ 'GET /api/chat': messages })
  const { unmount } = renderApp(<Nexo />, { value: { cache } })
  await within(log()).findByText('E depois disso?')
  expect(reacted()).toBeNull()
  unmount()
  renderApp(<Nexo />, { value: { cache } })
  expect(within(log()).getByText('E depois disso?')).toBeTruthy()
  expect(reacted()).toBeNull()
})

test.each([reply(500), { error: 'Não foi possível responder.' }, { text: '' }])(
  'failed or empty responses do not celebrate',
  async (response) => {
    mockApi({ 'GET /api/chat': [], 'POST /api/chat': response })
    renderApp(<Nexo />)
    await settle()
    type('Uma pergunta')
    await gone(() => screen.queryByLabelText('Nexo está preparando uma resposta'))
    expect(reacted()).toBeNull()
  },
)

test('a reply arriving while reading another conversation does not react there or on return', async () => {
  let answer = (_value: { text: string }) => {}
  mockApi({
    'GET /api/chat': messages,
    '/api/chat/threads': [thread({ game: null, np: null, name: null })],
    'POST /api/chat': () => new Promise((resolve) => (answer = resolve)),
  })
  const game = current as unknown as CurrentGame
  renderApp(<Nexo />, { value: { data: { ...SAMPLE_DATA, current: game } } })
  await within(log()).findByText('E depois disso?')
  type('O que vem depois?')
  fireEvent.click(await screen.findByRole('button', { name: /Geral/ }))
  await screen.findByText('Suas platinas, metas e próximos jogos.')
  await act(async () => answer({ text: 'Uma resposta nova para o jogo.' }))
  expect(reacted()).toBeNull()
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(game.name) }))
  await within(log()).findByText('Uma resposta nova para o jogo.')
  expect(reacted()).toBeNull()
})

test('the Home shortcut resumes the first conversation in canonical recency order', async () => {
  const game = current as unknown as CurrentGame
  const calls = mockApi({
    '/api/chat/threads': [thread({ game: game.game.id, np: game.np, name: game.name }), thread({})],
    '/api/chat': messages,
  })
  renderApp(<Nexo />, {
    path: '/nexo?resume=latest',
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game }, cache: { chatThreads: [thread({})] } },
  })
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  expect(calls.find((c) => c.path.startsWith('/api/chat?'))?.path).toBe(
    `/api/chat?game=${encodeURIComponent(game.game.id)}`,
  )
  expect(calls.some((c) => c.method === 'POST')).toBe(false)
})

test('resuming waits for history and never flashes the current conversation', async () => {
  mockApi({ '/api/chat/threads': never })
  renderApp(<Nexo />, { path: '/nexo?resume=latest', route: '/nexo' })
  expect(document.querySelector('.chat .sk')).toBeTruthy()
  expect(screen.queryByRole('combobox', { name: 'Mensagem para Nexo' })).toBeNull()
})

test('a resume history error is explicit instead of silently starting a chat', async () => {
  const calls = mockApi({ '/api/chat/threads': reply(500) })
  renderApp(<Nexo />, { path: '/nexo?resume=latest', route: '/nexo' })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(calls.some((c) => c.path.startsWith('/api/chat?') || c.method === 'POST')).toBe(false)
})

test('resuming without history keeps the empty conversation without creating messages', async () => {
  const calls = mockApi({ '/api/chat/threads': [], '/api/chat': [] })
  renderApp(<Nexo />, { path: '/nexo?resume=latest', route: '/nexo' })
  await gone(() => document.querySelector('.chat .sk'))
  expect(screen.getByRole('combobox', { name: 'Mensagem para Nexo' })).toBeTruthy()
  expect(calls.some((c) => c.method === 'POST')).toBe(false)
})

test('explicit game context takes precedence over resuming another conversation', async () => {
  const game = current as unknown as CurrentGame
  const calls = mockApi({ '/api/chat/threads': [thread({})], '/api/chat': messages })
  renderApp(<Nexo />, {
    path: `/nexo?resume=latest&game=${game.np}`,
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  expect(calls.some((c) => c.method === 'POST')).toBe(false)
})

test('the latest general conversation remains readable without changing game context', async () => {
  const game = current as unknown as CurrentGame
  const calls = mockApi({
    '/api/chat/threads': [thread({ game: null, np: null })],
    '/api/chat': messages,
  })
  renderApp(<Nexo />, {
    path: '/nexo?resume=latest',
    route: '/nexo',
    value: { data: { ...SAMPLE_DATA, current: game } },
  })
  expect(await screen.findByText('Suas platinas, metas e próximos jogos.')).toBeTruthy()
  expect(await screen.findByText('E depois disso?')).toBeTruthy()
  expect(calls.some((c) => c.path === '/api/chat?game=none')).toBe(true)
  expect(calls.some((c) => c.method === 'POST')).toBe(false)
})
