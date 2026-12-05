import { beforeEach, expect, test } from 'bun:test'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { SAMPLE_DATA } from '../../src/app/app-state'
import type { Tip } from '../../src/lib/types'
import { History } from '../../src/pages/history'
import { mockApi, never, renderApp, reply } from '../support/web'

const game = { id: 'game:19561', name: 'Days Gone' }
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

// The same timeline as the History stories.
const TIPS: Tip[] = [
  {
    id: 't1',
    kind: 'unlock',
    content: 'Achados e perdidos (bronze). Próximo: **Faça você mesmo no Oregon**.',
    created_at: hoursAgo(0),
    game,
  },
  {
    id: 't2',
    kind: 'chat',
    content: 'Sim: antes de terminar **Sarah está viva**, pegue os colecionáveis.',
    created_at: hoursAgo(0),
    game,
  },
  {
    id: 't4',
    kind: 'server',
    content: 'Os servidores de *Gran Turismo 7* voltaram.',
    created_at: hoursAgo(80),
    game: null,
  },
]

beforeEach(() => {
  mockApi({ '/api/profile': { platinums: [] } })
})

const filters = () => screen.getAllByRole('button').filter((b) => b.classList.contains('chip'))

test('everything Nexo said, grouped by day', () => {
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: TIPS } } })
  expect(screen.getByRole('heading', { level: 1, name: 'Histórico' })).toBeTruthy()
  const days = screen.getAllByRole('heading', { level: 3 })
  expect(days).toHaveLength(2)
  expect(days[0].textContent).toBe('Hoje2')
  expect(screen.getAllByRole('article')).toHaveLength(3)
  expect(filters().find((b) => b.className.includes('active'))?.textContent).toBe('todos')
})

test('a filter narrows the list and is kept for the next visit', () => {
  const cache: Record<string, unknown> = {}
  const { unmount } = renderApp(<History />, {
    value: { data: { ...SAMPLE_DATA, tips: TIPS }, cache },
  })
  fireEvent.click(screen.getByRole('button', { name: 'servidor' }))
  expect(screen.getAllByRole('article')).toHaveLength(1)
  expect(screen.getByText('Sua biblioteca')).toBeTruthy()
  expect(cache.tipKind).toBe('server')
  unmount()

  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: TIPS }, cache } })
  expect(screen.getByRole('button', { name: 'servidor' }).className).toContain('active')
})

test('a filter with nothing has its own empty state, with a way back', () => {
  renderApp(<History />, {
    value: { data: { ...SAMPLE_DATA, tips: TIPS }, cache: { tipKind: 'route' } },
  })
  expect(screen.getByText('Nada de rota ainda')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Ver todos' }))
  expect(screen.getAllByRole('article')).toHaveLength(3)
})

test('an unknown kind is named as it came', () => {
  renderApp(<History />, {
    value: { data: { ...SAMPLE_DATA, tips: TIPS }, cache: { tipKind: 'novo' } },
  })
  expect(screen.getByText('Nada de novo ainda')).toBeTruthy()
})

test('no history yet', () => {
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [] } } })
  expect(screen.getByText('Nada no histórico ainda')).toBeTruthy()
})

test('loading, then a failed sync', () => {
  const { container, unmount } = renderApp(<History />, { value: { data: null } })
  expect(container.querySelectorAll('#tips .tip')).toHaveLength(5)
  unmount()
  renderApp(<History />, { value: { data: null, sync: 'failed' } })
  expect(screen.getByRole('alert').textContent).toContain('Não conseguimos carregar o histórico.')
})

test("a tip an assistant saved carries the assistant's name and its own filter", () => {
  const tip: Tip = {
    id: 't9',
    kind: 'assistant',
    assistant: 'claude',
    content: 'Use o arco no chefe.',
    created_at: hoursAgo(1),
    game,
  }
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [...TIPS, tip] } } })
  fireEvent.click(screen.getByRole('button', { name: 'assistentes' }))
  expect(screen.getAllByRole('article')).toHaveLength(1)
  expect(document.querySelector('.entry .k')?.textContent).toBe('Claude')
})

test('the close of a sitting has its own tag and filter', () => {
  const recap: Tip = {
    id: 't0',
    kind: 'recap',
    content: '🎮 **Sua sessão de Days Gone**: 2 troféus',
    created_at: hoursAgo(0),
    game,
  }
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [recap, ...TIPS] } } })
  fireEvent.click(screen.getByRole('button', { name: 'resumo' }))
  expect(screen.getAllByRole('article')).toHaveLength(1)
  expect(document.querySelector('.entry .k')?.textContent).toBe('resumo')
})

test('a digest of deals shows the covers of the games it names, under the interests', () => {
  const tip: Tip = {
    id: 't10',
    kind: 'deal',
    content: '2 jogos dos seus interesses estão mais baratos na PS Store:',
    created_at: hoursAgo(1),
    game: null,
    games: [
      { id: 'game:1', name: 'Days Gone', cover_url: 'https://img/1.jpg' },
      { id: 'game:2', name: 'Inside' },
    ],
  }
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [tip] } } })
  const stack = document.querySelector('.entry-covers') as HTMLElement
  expect(stack.dataset.count).toBe('2')
  expect(stack.querySelector('img')?.getAttribute('src')).toBe('https://img/1.jpg')
  // A game without a cover gets the placeholder with its initial.
  expect(stack.querySelector('.cover-placeholder')).toBeTruthy()
  expect(screen.getByText('Seus interesses')).toBeTruthy()
})

test('past four games, the last cover of the mosaic says how many more', () => {
  const games = ['1', '2', '3', '4'].map((n) => ({ id: `game:${n}`, name: `Jogo ${n}` }))
  const tip: Tip = {
    id: 't11',
    kind: 'deal',
    content: '6 jogos dos seus interesses estão mais baratos na PS Store:',
    created_at: hoursAgo(1),
    game: null,
    games,
    games_count: 6,
  }
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [tip] } } })
  expect(document.querySelector('.entry-covers-more')?.textContent).toBe('+3')
})

test('a push opens the selected old tip even when it is absent from the loaded history and filter', async () => {
  const calls = mockApi({
    '/api/profile': { platinums: [] },
    '/api/tip': { ...TIPS[0], id: 'tip:old', content: 'Take the missable before chapter three' },
  })
  renderApp(<History />, {
    path: '/history?tip=tip%3Aold',
    value: { data: { ...SAMPLE_DATA, tips: [] }, cache: { tipKind: 'chat' } },
  })
  expect(await screen.findByText('Take the missable before chapter three')).toBeTruthy()
  expect(calls[0].path).toBe('/api/tip?id=tip%3Aold')
  expect(screen.getByRole('link', { name: 'Ver todos' })).toBeTruthy()
})

test('a deleted tip or a tip of another account has a safe empty state', async () => {
  mockApi({ '/api/profile': { platinums: [] }, '/api/tip': reply(404) })
  renderApp(<History />, { path: '/history?tip=tip%3Aother' })
  expect(await screen.findByText('Esta dica não está disponível para esta conta.')).toBeTruthy()
})

test('the selected tip has a skeleton and a retryable failure', async () => {
  mockApi({ '/api/profile': { platinums: [] }, '/api/tip': never })
  const first = renderApp(<History />, { path: '/history?tip=tip%3Aold' })
  expect(first.container.querySelector('.sk')).toBeTruthy()
  first.unmount()
  let failed = true
  mockApi({
    '/api/profile': { platinums: [] },
    '/api/tip': () => (failed ? reply(500) : { ...TIPS[0], content: 'Recovered tip' }),
  })
  renderApp(<History />, { path: '/history?tip=tip%3Aold' })
  const retry = await screen.findByRole('button', { name: 'Tentar novamente' })
  failed = false
  fireEvent.click(retry)
  expect(await screen.findByText('Recovered tip')).toBeTruthy()
})

test("only each game's latest notice asks what is next; a chat tip or a server notice does not", async () => {
  mockApi({ '/api/profile': { platinums: [] } })
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: TIPS } } })
  const asks = await screen.findAllByRole('link', { name: /E agora, o que eu faço/ })
  expect(asks).toHaveLength(1)
  const href = new URL(asks[0].getAttribute('href') ?? '', 'http://x')
  expect(href.searchParams.get('game')).toBe('game:19561')
  expect(href.searchParams.get('ask')).toBe('notice')
})

test('a game already platinum has no next step to ask about', async () => {
  const calls = mockApi({ '/api/profile': { platinums: [{ game }] } })
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: TIPS } } })
  await waitFor(() => expect(calls.some((c) => c.path === '/api/profile')).toBe(true))
  await new Promise((r) => setTimeout(r, 20))
  expect(screen.queryByRole('link', { name: /E agora, o que eu faço/ })).toBeNull()
})

test('a platinum notice only asks to be shared, even before the platinum reaches the list', async () => {
  mockApi({ '/api/profile': { platinums: [] } })
  const platinum: Tip = { ...TIPS[0], id: 'tp', kind: 'platinum', content: 'PLATINOU!' }
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [platinum] } } })
  expect(await screen.findByRole('button', { name: /Compartilhar platina/ })).toBeTruthy()
  expect(screen.queryByRole('link', { name: /E agora, o que eu faço/ })).toBeNull()
})

test("a deal notice links to the game's PS Store page, and a digest of deals to the deals", async () => {
  mockApi({ '/api/profile': { platinums: [] } })
  const one: Tip = {
    ...TIPS[0],
    id: 'td',
    kind: 'deal',
    content: '**Dead Island 2** está com 90% de desconto na PS Store.',
    game: { ...game, store_url: 'https://store.playstation.com/pt-br/concept/1' },
  }
  const digest: Tip = {
    ...TIPS[0],
    id: 'tg',
    kind: 'deal',
    content: '2 jogos dos seus interesses estão mais baratos na PS Store.',
    game: null,
    games: [game, { ...game, id: 'game:2' }],
  }
  renderApp(<History />, { value: { data: { ...SAMPLE_DATA, tips: [one, digest] } } })
  const store = await screen.findByRole('link', { name: /Ver na PS Store/ })
  expect(store.getAttribute('href')).toBe('https://store.playstation.com/pt-br/concept/1')
  expect(store.getAttribute('target')).toBe('_blank')
  expect(screen.getByRole('link', { name: /Ver as promoções/ }).getAttribute('href')).toBe(
    '/games?tab=goals',
  )
})
