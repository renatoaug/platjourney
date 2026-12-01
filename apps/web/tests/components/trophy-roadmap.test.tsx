import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { Journey } from '../../src/components/journey'
import { JourneyCampaign } from '../../src/components/journey-campaign'
import { RoadmapChapters, RoadmapFocus } from '../../src/components/trophy-roadmap'
import { current } from '../../src/fixtures'
import { routeFocus, routeGame } from '../../src/fixtures/route'
import type { CurrentGame, GuideDetail, Trophy } from '../../src/lib/types'
import { mockApi, mockViewport, renderApp } from '../support/web'

afterEach(() => mock.restore())

beforeEach(() => {
  // The road asks for the session plan; the advice for the trophy's comments. Neither is needed.
  mockApi({ '/api/plan': { plan: null } })
})

const game: CurrentGame = {
  ...current,
  trophies: [
    {
      id: 0,
      name: 'Complete',
      detail: 'Earn everything',
      type: 'platinum',
      groupId: 'default',
      earned: false,
    },
    {
      id: 1,
      name: 'First step',
      detail: 'Explore',
      type: 'bronze',
      groupId: 'default',
      earned: true,
    },
    {
      id: 2,
      name: 'Secret scene',
      detail: 'Secret plot',
      type: 'gold',
      groupId: 'default',
      earned: false,
      hidden: true,
    },
  ],
  guide: {
    ...(current.guide as GuideDetail),
    roadmap: [{ phase: 'Explore', goal: '', trophies: ['First step', 'Secret scene'] }],
    tricks: [
      { trophy: 'First step', trick: 'Use **the path** <script>bad()</script>' },
      { trophy: 'Secret scene', trick: 'Secret advice' },
    ],
    missables: [],
    onlineTrophies: [],
  },
}

/** The advice card for one trophy of the game, as the road shows it under the chosen stop. */
function focus(data: CurrentGame, name: string, suggested = false) {
  const selected = data.trophies.find((x) => x.name === name) as Trophy
  return renderApp(
    <RoadmapFocus game={data} selected={selected} target={suggested ? selected : undefined} />,
  )
}

/** A route trophy still to get, with the rest of the route as it was. */
function pendingFirst(data: CurrentGame, guide: GuideDetail): CurrentGame {
  const [first, ...rest] = data.trophies
  return { ...data, guide, trophies: [{ ...first, earned: false, earnedAt: undefined }, ...rest] }
}

const heading = () => document.querySelector('.roadmap-destination h3')?.textContent
const advice = () => document.querySelector('.roadmap-advice')?.textContent ?? ''
const stops = () => [...document.querySelectorAll<HTMLButtonElement>('.road-stop')]
const stop = (name: string) => screen.getByRole('button', { name })
const chosen = () => document.querySelector('.road-stop[aria-current="step"]')

// The road

test('one road holds what was earned behind the player and opens on the suggestion without changing progress', () => {
  const data = routeGame(['Primeiro Passo', 'Mira Certeira'])
  const before = structuredClone(data.trophies)
  renderApp(<JourneyCampaign game={data} />)
  expect(document.querySelectorAll('.road-stop.is-behind')).toHaveLength(2)
  expect(stop('Primeiro Passo').classList.contains('is-behind')).toBe(true)
  const next = document.querySelector('.road-stop.is-next')
  expect(next?.getAttribute('aria-label')).toBe(data.focus?.trophy?.name)
  expect(chosen()).toBe(next)
  expect(heading()).toBe(data.focus?.trophy?.name)
  expect(data.trophies).toEqual(before)
})

test('the arrows walk back over earned trophies on the same road and the target returns to the suggestion', () => {
  const data = routeGame(['Primeiro Passo', 'Mira Certeira'])
  data.trophies = data.trophies.map((t) => ({
    ...t,
    earnedAt: t.earned
      ? t.name === 'Mira Certeira'
        ? '2024-01-01T10:00:00Z'
        : '2024-01-01T11:00:00Z'
      : undefined,
  }))
  const before = structuredClone(data.trophies)
  renderApp(<JourneyCampaign game={data} />)
  const first = heading()
  const order = stops().map((x) => x.getAttribute('aria-label'))
  // Earned by date: the oldest first, right before the player.
  expect(order.slice(0, 2)).toEqual(['Mira Certeira', 'Primeiro Passo'])
  fireEvent.click(screen.getByRole('button', { name: 'Troféu anterior' }))
  expect(heading()).toBe('Primeiro Passo')
  fireEvent.click(screen.getByRole('button', { name: 'Troféu anterior' }))
  expect(heading()).toBe('Mira Certeira')
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao próximo troféu' }))
  expect(heading()).toBe(first)
  expect(stops().map((x) => x.getAttribute('aria-label'))).toEqual(order)
  expect(data.trophies).toEqual(before)
})

test('the phone journey page opens at a pending trophy; the list and the guide stay on their own pages', async () => {
  mockViewport(375)
  const { container } = renderApp(<Journey game={game} plan={null} />, {
    path: '/game?view=journey',
  })
  await screen.findByRole('heading', { level: 1, name: 'Jornada da platina' })
  expect(heading()).toBe('Secret scene')
  expect(container.querySelectorAll('.road-stop')).toHaveLength(2)
  expect(container.querySelector('.road-count')?.textContent).toContain('1 conquistado')
  // The trophies stay on the game screen and the guide on its own page.
  expect(container.querySelector('.journey-trophies')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para o jogo' }))
  expect(container.querySelector('.journey-trophies')).toBeTruthy()
  expect(container.querySelector('.journey-campaign')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /^Guia da platina/ }))
  expect(container.querySelector('.journey-guide')).toBeTruthy()
})

test('hidden trophies show in full on the road, guide markup is sanitized and links keep the trophy', () => {
  const { container } = renderApp(<JourneyCampaign game={game} />, { path: '/game' })
  // As in the trophy list: hiding spoilers waits for a profile setting that covers every screen.
  expect(screen.queryByRole('button', { name: 'Revelar ocultos' })).toBeNull()
  expect(screen.getByText('Secret advice')).toBeTruthy()
  expect(heading()).toBe('Secret scene')
  const link = container.querySelector<HTMLAnchorElement>('.roadmap-ask')
  expect(new URL(link?.href ?? 'http://localhost/').searchParams.get('trophy')).toBe('Secret scene')
  fireEvent.click(stop('First step'))
  expect(container.querySelector('.roadmap-advice strong')?.textContent).toBe('the path')
  expect(container.querySelector('script')).toBeNull()
  expect(heading()).toBe('First step')
})

test('the card alone keeps a hidden trophy still to get a secret', () => {
  const { container } = focus(game, 'Secret scene')
  expect(heading()).toBe('Troféu oculto')
  expect(container.querySelector('.roadmap-objective')?.textContent).toContain('protegidos')
  expect(container.textContent).not.toContain('Secret advice')
})

test('earned stops stay reachable, and the destination opens the platinum without earning it', () => {
  const completed = { ...game.trophies[2], hidden: false, earned: true }
  const data = { ...game, trophies: [game.trophies[0], game.trophies[1], completed] }
  renderApp(<JourneyCampaign game={data} />)
  expect(document.querySelector('.roadmap-chapters')).toBeNull()
  expect(document.querySelectorAll('.road-stop.is-behind')).toHaveLength(2)
  fireEvent.click(stop('First step'))
  expect(heading()).toBe('First step')
  fireEvent.click(stop('Secret scene'))
  expect(heading()).toBe('Secret scene')
  fireEvent.click(screen.getByRole('button', { name: 'Destino: Complete' }))
  expect(heading()).toBe('Complete')
  expect(game.trophies[0].earned).toBe(false)
})

test('next and previous step through pending trophies; with everything earned the destination is earned', () => {
  const items = game.trophies.map((x) => ({ ...x, earned: false, hidden: false }))
  const { unmount } = renderApp(<JourneyCampaign game={{ ...game, trophies: items }} />)
  expect(heading()).toBe('First step')
  fireEvent.click(screen.getByRole('button', { name: 'Próximo troféu' }))
  expect(heading()).toBe('Secret scene')
  fireEvent.click(screen.getByRole('button', { name: 'Troféu anterior' }))
  expect(heading()).toBe('First step')
  expect(items.every((x) => !x.earned)).toBe(true)
  unmount()
  renderApp(
    <JourneyCampaign game={{ ...game, trophies: items.map((x) => ({ ...x, earned: true })) }} />,
  )
  expect(document.querySelectorAll('.road-stop.is-behind')).toHaveLength(2)
  expect(document.querySelector('.road-stop.is-next')).toBeNull()
  expect(document.querySelector('.road-goal.is-earned')).toBeTruthy()
  // The journey is over: it opens on the platinum, says so, and nobody stands on the road.
  expect(heading()).toBe('Complete')
  expect(document.querySelector('.road-you')).toBeNull()
  expect(screen.getByText('Platina conquistada')).toBeTruthy()
  expect(screen.getByText(/^Jornada completa/)).toBeTruthy()
  expect(screen.getByText(/^Platina conquistada: este é o caminho/)).toBeTruthy()
})

test('road artwork and missable signals use exact guide facts', () => {
  const items = game.trophies.map((t, i) => ({
    ...t,
    earned: false,
    iconUrl: `/synthetic-trophy-${i}.png`,
  }))
  const guide = {
    ...(game.guide as GuideDetail),
    hasMissables: true,
    missables: [
      { trophy: 'First step', when: 'Before moving on', how: 'Check the objective' },
      { trophy: 'Secret scene', when: 'Secret warning', how: 'Hidden guidance' },
      { trophy: 'Unmatched trophy', when: 'Unmatched', how: '' },
    ],
  }
  const { unmount } = renderApp(<JourneyCampaign game={{ ...game, trophies: items, guide }} />)
  const [first, second] = stops()
  expect(stops()).toHaveLength(2)
  expect(document.querySelectorAll('.road-stop.is-missable')).toHaveLength(2)
  expect(first.querySelector('img')?.getAttribute('src')).toBe('/synthetic-trophy-1.png')
  // A hidden trophy shows its art, name and risk, as in the trophy list.
  expect(second.querySelector('img')?.getAttribute('src')).toBe('/synthetic-trophy-2.png')
  expect(second.textContent).toContain('Secret scene')
  // The platinum closes the road, apart from the stops.
  expect(screen.getByRole('button', { name: 'Destino: Complete' })).toBeTruthy()
  expect(document.querySelector('.roadmap-destination .roadmap-route-risk')).toBeTruthy()
  expect(screen.getByText('Before moving on')).toBeTruthy()
  // The trophy's own trick already says how.
  expect(screen.queryByText('Check the objective')).toBeNull()
  const art = first.querySelector('img')
  if (!art) throw new Error('missing trophy artwork')
  fireEvent.error(art)
  // A file PSN no longer serves falls back to the tier's medal, the name still beside it.
  expect(first.querySelector('img[src="/synthetic-trophy-1.png"]')).toBeNull()
  expect(first.textContent).toContain('First step')
  unmount()
  renderApp(
    <JourneyCampaign game={{ ...game, trophies: items, guide: { ...guide, missables: [] } }} />,
  )
  expect(document.querySelectorAll('.road-stop.is-missable, .roadmap-route-risk')).toHaveLength(0)
})

test('only the chosen stop is tabbable, and the keyboard moves it', () => {
  renderApp(
    <JourneyCampaign
      game={{ ...game, trophies: game.trophies.map((x) => ({ ...x, earned: false })) }}
    />,
  )
  const [first, second] = stops()
  expect(first.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)
  fireEvent.keyDown(screen.getByRole('toolbar'), { key: 'ArrowRight' })
  expect(first.tabIndex).toBe(-1)
  expect(second.tabIndex).toBe(0)
})

test('an earned trophy shows its art and full description without changing progress', () => {
  const earned = {
    ...game.trophies[1],
    iconUrl: '/synthetic-earned.png',
    detail: 'Complete objective description',
  }
  const { container } = renderApp(
    <JourneyCampaign game={{ ...game, trophies: [game.trophies[0], earned] }} />,
  )
  const button = stop(earned.name)
  expect(button.classList.contains('is-behind')).toBe(true)
  expect(button.querySelector('.road-check')).toBeTruthy()
  const art = button.querySelector('img')
  expect(art?.getAttribute('src')).toBe(earned.iconUrl)
  fireEvent.click(button)
  expect(heading()).toBe(earned.name)
  expect(container.querySelector('.roadmap-state')?.textContent).toBe('Conquistado')
  expect(container.querySelector('.roadmap-objective')?.textContent).toContain(earned.detail)
  expect(earned.earned).toBe(true)
})

test('counters stay present while walking the road and never complete from a full counter alone', () => {
  const items = [
    { ...game.trophies[1], earned: false, hidden: false, progressValue: 10, progressTarget: 10 },
    game.trophies[0],
  ]
  const { unmount } = renderApp(<JourneyCampaign game={{ ...game, trophies: items }} />)
  const counters = () =>
    screen.getByRole('heading', { name: 'Contadores' }).closest('section')?.textContent ?? ''
  expect(counters()).toContain('First step')
  expect(counters()).toContain('10 / 10')
  expect(stop('First step').classList.contains('is-ahead')).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Destino: Complete' }))
  expect(heading()).toBe('Complete')
  expect(counters()).toContain('First step')
  unmount()
  renderApp(
    <JourneyCampaign game={{ ...game, trophies: items.map((t) => ({ ...t, earned: true })) }} />,
  )
  expect(counters()).toContain('A PSN ainda não informou contadores')
})

test('a zero counter stays visible on the card and no counter is invented', () => {
  const data = {
    ...game,
    guide: null,
    trophies: [{ ...game.trophies[1], earned: false, progressValue: 0, progressTarget: 10 }],
  }
  const { container, unmount } = focus(data, 'First step')
  expect(
    screen.getByRole('progressbar', { name: 'Progresso do troféu na PSN: 0 / 10' }),
  ).toBeTruthy()
  unmount()
  focus({ ...data, trophies: [{ ...data.trophies[0], progressValue: null }] }, 'First step')
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(container.textContent).not.toContain('não têm uma correspondência única')
})

test('the road leads, the card follows the choice and the destination is the platinum, without writing progress', () => {
  const data = routeGame(['Primeiro Passo', 'Mira Certeira'])
  const before = structuredClone(data.trophies)
  const { container } = renderApp(<JourneyCampaign game={data} />)
  const road = container.querySelector('.journey-road')
  expect(road?.firstElementChild?.className).toBe('road-frame')
  expect(road?.querySelector('.road-advice .roadmap-focus')).toBeTruthy()
  expect(container.querySelector('.roadmap-objective')?.textContent?.length).toBeGreaterThan(10)
  const initial = heading()
  const order = stops().map((x) => x.getAttribute('aria-label'))
  fireEvent.click(screen.getByRole('button', { name: 'Próximo troféu' }))
  expect(heading()).not.toBe(initial)
  expect(stops().map((x) => x.getAttribute('aria-label'))).toEqual(order)
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao próximo troféu' }))
  expect(heading()).toBe(initial)
  fireEvent.click(screen.getByRole('button', { name: 'Destino: Lenda' }))
  expect(heading()).toBe('Lenda')
  expect(data.trophies).toEqual(before)
})

test('a trophy chosen in the panel under the road becomes the chosen stop', () => {
  const data = routeGame(['Primeiro Passo', 'Mira Certeira'])
  renderApp(<JourneyCampaign game={data} />)
  const now = screen
    .getByRole('heading', { name: 'O que sai a partir de onde você está' })
    .closest('section') as HTMLElement
  const rows = within(now).getAllByRole('button')
  const row = rows.at(-1) as HTMLElement
  const name = row.querySelector('.campaign-row-copy b')?.textContent ?? ''
  fireEvent.click(row)
  expect(heading()).toBe(name)
  expect(chosen()?.getAttribute('aria-label')).toBe(name)
})

test('the road ends at the base platinum, while additional trophies open from their own list', () => {
  const dlc = { ...game.trophies[1], id: 99, groupId: '1', name: 'Extra objective', earned: false }
  const data = { ...game, trophies: [...game.trophies, dlc] }
  const { container } = renderApp(<JourneyCampaign game={data} />)
  expect(stops().map((x) => x.getAttribute('aria-label'))).not.toContain('Extra objective')
  expect(screen.getByRole('button', { name: 'Destino: Complete' })).toBeTruthy()
  const extra = [...container.querySelectorAll('details.campaign-outside')].find((x) =>
    x.querySelector('summary')?.textContent?.includes('Conteúdo adicional · 1'),
  )
  if (!extra) throw new Error('additional content missing')
  fireEvent.click(within(extra as HTMLElement).getByRole('button', { name: /Extra objective/ }))
  expect(heading()).toBe('Extra objective')
  expect(data.trophies[3].earned).toBe(false)
})

test('a sync orders new achievements by date behind the player and moves the suggestion on', () => {
  const original = routeGame(['Primeiro Passo'])
  original.trophies = original.trophies.map((t) => ({
    ...t,
    earnedAt: t.earned ? '2024-01-03T12:00:00Z' : undefined,
  }))
  function LiveSync() {
    const [data, setData] = useState(original)
    return (
      <>
        <button
          type="button"
          onClick={() => {
            const trophies = data.trophies.map((t) =>
              t.name === 'Mira Certeira'
                ? { ...t, earned: true, earnedAt: '2024-01-02T12:00:00Z' }
                : t,
            )
            setData({ ...data, trophies, focus: routeFocus(trophies) })
          }}
        >
          Receive sync
        </button>
        <JourneyCampaign game={data} />
      </>
    )
  }
  renderApp(<LiveSync />)
  expect(heading()).toBe('Mira Certeira')
  fireEvent.click(screen.getByRole('button', { name: 'Receive sync' }))
  expect(heading()).toBe('Segundo Ato')
  const names = stops().map((x) => x.getAttribute('aria-label'))
  expect(names.slice(0, 3)).toEqual(['Mira Certeira', 'Primeiro Passo', 'Segundo Ato'])
  fireEvent.click(screen.getByRole('button', { name: 'Troféu anterior' }))
  expect(heading()).toBe('Primeiro Passo')
  expect(stops().map((x) => x.getAttribute('aria-label'))).toEqual(names)
  expect(original.trophies.filter((t) => t.earned)).toHaveLength(1)
})

test('live progress moves the suggestion when nothing was chosen', () => {
  function Live() {
    const [data, setData] = useState(routeGame())
    return (
      <>
        <button type="button" onClick={() => setData(routeGame(['Primeiro Passo']))}>
          New milestone
        </button>
        <JourneyCampaign game={data} />
      </>
    )
  }
  renderApp(<Live />)
  expect(heading()).toBe('Primeiro Passo')
  fireEvent.click(screen.getByRole('button', { name: 'New milestone' }))
  expect(heading()).toBe('Mira Certeira')
})

test('the suggestion stays marked while another stop is inspected', () => {
  renderApp(<JourneyCampaign game={routeGame()} />)
  const marker = document.querySelector('.road-stop.is-next')
  expect(marker).toBeTruthy()
  expect(document.querySelector('.roadmap-step.is-suggested')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo troféu' }))
  expect(document.querySelector('.road-stop.is-next')).toBe(marker)
  expect(document.querySelector('.roadmap-step.is-suggested')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao próximo troféu' }))
  expect(document.querySelector('.roadmap-step.is-suggested')).toBeTruthy()
})

test('a catalog preview keeps the chat on the catalog game', () => {
  const data = routeGame()
  const { container } = renderApp(<JourneyCampaign preview game={{ ...data, np: data.game.id }} />)
  expect(container.querySelector('.roadmap-ask')?.getAttribute('href')).toContain(
    'game=game%3A900001',
  )
})

// The advice card

test('a finger swipe on the card moves to the trophy beside it on the route', () => {
  const data = routeGame()
  const route = data.trophies.slice(1, 4)
  const choose = mock()
  const { container } = renderApp(
    <RoadmapFocus game={data} selected={route[1]} route={route} choose={choose} />,
  )
  const card = container.querySelector<HTMLElement>('.roadmap-focus')
  if (!card) throw new Error('card missing')
  const swipe = (from: number, to: number, pointerType = 'touch', dy = 4) => {
    fireEvent.pointerDown(card, { clientX: from, clientY: 100, pointerType })
    fireEvent.pointerUp(card, { clientX: to, clientY: 100 + dy, pointerType })
  }
  swipe(250, 120)
  expect(choose).toHaveBeenLastCalledWith(route[2])
  swipe(120, 250)
  expect(choose).toHaveBeenLastCalledWith(route[0])
  // Too short, mostly up or down, or with a mouse: nothing moves.
  choose.mockClear()
  swipe(200, 180)
  swipe(200, 120, 'mouse')
  swipe(200, 140, 'touch', 200)
  expect(choose).not.toHaveBeenCalled()
})

test('objective and stored guidance have distinct icons, while missing advice adds no filler', () => {
  const pending = { ...game, trophies: [{ ...game.trophies[1], earned: false }] }
  const { container, unmount } = focus(pending, 'First step')
  expect(container.querySelector('.roadmap-objective use')?.getAttribute('href')).toBe(
    '#icon-target',
  )
  expect(screen.getByText('Como fazer')).toBeTruthy()
  expect(container.querySelector('.roadmap-advice-label use')?.getAttribute('href')).toBe(
    '#icon-nexo',
  )
  expect(container.querySelector('.roadmap-advice strong')?.textContent).toBe('the path')
  unmount()
  focus({ ...pending, guide: null }, 'First step')
  expect(screen.queryByText('Como fazer')).toBeNull()
  expect(screen.queryByRole('group', { name: 'Essa dica ajudou?' })).toBeNull()
  expect(screen.queryByText('Sem dica específica no guia.')).toBeNull()
  // A trophy still to get with no advice: the ready questions, each sending itself to the Nexo.
  expect(screen.queryByRole('link', { name: 'Perguntar ao Nexo' })).toBeNull()
  const how = screen.getByRole('link', { name: 'Como pegar?' })
  expect(how.getAttribute('href')).toContain('trophy=')
  expect(how.getAttribute('href')).toContain('ask=how')
  expect(screen.getByRole('link', { name: 'Quando fazer?' })).toBeTruthy()
})

test('a trophy shows its own tips, not its phase plan', () => {
  focus(routeGame(['Primeiro Passo']), 'Mira Certeira', true)
  expect(screen.getByRole('heading', { name: 'Mira Certeira', level: 3 })).toBeTruthy()
  expect(advice()).toContain('Carregue cada disparo')
  expect(advice()).not.toContain('Avance pela história')
})

test('two trophies of a phase do not show the same text', () => {
  const data = routeGame()
  const { unmount } = focus(data, 'Sem Atalho')
  expect(advice()).toContain('Treine o bloqueio no modo arena')
  unmount()
  focus(data, 'Só a Descrição')
  expect(advice()).not.toContain('Treine o bloqueio')
})

test('a tip that repeats the warning or the trick is not shown twice', () => {
  const data = routeGame()
  const { container, unmount } = focus(data, 'Piedade')
  expect(container.querySelector('.roadmap-caution')?.textContent).toContain('guarda ferido')
  expect(container.querySelector('.roadmap-advice .roadmap-tips')).toBeNull()
  unmount()
  focus(data, 'Perito')
  expect(advice()).toContain('Use o bloqueio')
})

test('a trick stands alone: no guide mentions beside it, and no warning once earned', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const guide = {
    ...(data.guide as GuideDetail),
    tricks: [{ trophy: first.name, trick: 'O macete completo' }],
    earlyTips: [`Antes de tudo, pegue **${first.name}** no primeiro capítulo.`],
    missables: [{ trophy: first.name, when: 'Antes do portão', how: 'Faça assim' }],
  }
  const { unmount } = focus(pendingFirst(data, guide), first.name)
  expect(advice()).toContain('O macete completo')
  expect(advice()).toContain('Antes do portão')
  expect(advice()).not.toContain('Faça assim')
  expect(advice()).not.toContain('primeiro capítulo')
  unmount()
  const earned = { ...first, earned: true, earnedAt: '2026-01-01T10:00:00Z' }
  const again = focus({ ...data, guide, trophies: [earned, ...data.trophies.slice(1)] }, first.name)
  expect(again.container.querySelector('.roadmap-caution')).toBeNull()
})

test('the card tags the trophy with its kind, and a guide without kinds shows none', () => {
  const data = routeGame()
  const guide = {
    ...(data.guide as GuideDetail),
    trophyKinds: [{ trophy: 'Perito', kind: 'hunt' as const }],
  }
  const { container, unmount } = focus({ ...data, guide }, 'Perito')
  expect(container.querySelector('.roadmap-destination .roadmap-kind')?.textContent).toBe('Caçada')
  unmount()
  const plain = focus(data, 'Perito')
  expect(plain.container.querySelector('.roadmap-kind')).toBeNull()
})

test('a collection folds its checklist and keeps each step', () => {
  const { container } = focus(routeGame(), 'Colecionador')
  const list = container.querySelector('.roadmap-advice-details')
  expect(list?.querySelector('summary')?.textContent).toBe('Ver os 3 pontos do roteiro')
  expect(list?.textContent).toContain('Praça do mercado')
  expect(list?.textContent).toContain('Contorne pela esquerda')
  expect(list?.textContent).toContain('Volte pela seleção de capítulo')
})

test('a trophy the guide does not explain gets its description and Nexo, with no invented advice', () => {
  const { container } = focus(routeGame(), 'Só a Descrição')
  expect(container.querySelector('.roadmap-objective')?.textContent).toContain('não explica')
  expect(container.querySelector('.roadmap-advice .roadmap-tips')).toBeNull()
  expect(container.querySelector('.roadmap-advice-label')).toBeNull()
  expect(
    container.querySelector('.roadmap-advice .roadmap-ask-chip')?.getAttribute('href'),
  ).toContain('ask=how')
})

test('asking the Nexo sits on the line of "How to do it"', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const guide = {
    ...(data.guide as GuideDetail),
    tricks: [
      { trophy: first.name, trick: 'Esse troféu sai na primeira curtida.\n\nAperte o touchpad.' },
    ],
  }
  const { container } = focus(pendingFirst(data, guide), first.name)
  const head = container.querySelector('.roadmap-advice-head')
  expect(head?.querySelector('.roadmap-advice-label')?.textContent).toBe('Como fazer')
  expect(head?.querySelector('.roadmap-ask')?.textContent).toBe('Perguntar ao Nexo')
  expect(container.querySelector('.nexo-asks')).toBeNull()
})

test('a collection indexes its pieces by stretch, the stretches list by chapter, and a story trophy shows its own', () => {
  const data = routeGame()
  const [story, collection, other] = data.trophies
  const piece = (n: number) => ({
    kind: 'collectible',
    trophy: collection.name,
    name: `Flor ${n}/3`,
    where: `Capítulo ${n}`,
    text: `Flor ${n}`,
    steps: [`Siga pela direita até a flor ${n}.`],
  })
  const guide = {
    ...(data.guide as GuideDetail),
    tricks: [
      { trophy: collection.name, trick: 'Esse troféu é da coleção.\n\nPegue as três flores.' },
    ],
    trophyKinds: [{ trophy: story.name, kind: 'natural' as const }],
    milestones: [
      {
        after: story.name,
        tips: [
          piece(1),
          { kind: 'item', trophy: null, text: 'Guarde as pedras para o chefe.' },
          { kind: 'collectible', trophy: other.name, text: 'Souvenir 1/2 no barco.' },
        ],
      },
      { after: other.name, tips: [piece(2), piece(3)] },
    ],
  }
  const open = {
    ...data,
    guide,
    trophies: data.trophies.map((t) => ({ ...t, earned: false, earnedAt: undefined })),
  }
  const show = (name: string) => {
    cleanup()
    const selected = open.trophies.find((x) => x.name === name) as Trophy
    return renderApp(
      <>
        <RoadmapFocus game={open} selected={selected} />
        <RoadmapChapters game={open} />
      </>,
    )
  }
  const { container } = show(collection.name)
  expect(advice()).toContain('Pegue as três flores.')
  // Under the trophy, an index: each piece and its stretch; the steps stay in "By chapter".
  const index = [...container.querySelectorAll('.roadmap-index button')].map((b) => b.textContent)
  expect(index).toEqual([
    expect.stringContaining('Flor 1/3'),
    expect.stringContaining('Flor 2/3'),
    expect.stringContaining('Flor 3/3'),
  ])
  expect(advice()).not.toContain('Siga pela direita até a flor 2.')
  const chapters = container.querySelector('.roadmap-chapters')
  expect(chapters?.querySelector('summary')?.textContent).toContain('Por capítulo')
  expect(chapters?.textContent).toContain('Siga pela direita até a flor 2.')
  expect(advice()).not.toContain('cai naturalmente')
  show(story.name)
  // A story trophy with no steps of its own says it comes with the story.
  expect(advice()).toContain('Esse troféu cai naturalmente durante a história.')
  expect(advice()).toContain('Pra aproveitar depois deste troféu')
  expect(advice()).toContain('Guarde as pedras para o chefe.')
  expect(advice()).toContain('Souvenir 1/2 no barco.')
})

test('by chapter, the stretch the player reached opens first', () => {
  const data = routeGame(['Primeiro Passo', 'Mira Certeira', 'Segundo Ato'])
  const { container } = renderApp(<RoadmapChapters game={data} />)
  const chapters = [...container.querySelectorAll<HTMLDetailsElement>('.roadmap-chapter')]
  expect(chapters).toHaveLength(3)
  expect(chapters.map((x) => x.open)).toEqual([false, true, false])
  expect(chapters[1].querySelector('summary')?.textContent).toContain('Segundo Ato')
  cleanup()
  const none = renderApp(
    <RoadmapChapters
      game={{ ...data, guide: { ...(data.guide as GuideDetail), milestones: [] } }}
    />,
  )
  expect(none.container.querySelector('.roadmap-chapters')).toBeNull()
})

test('a stretch tip with steps says which trophy it is for, unless it sits under that trophy', () => {
  const data = routeGame()
  const [story, , other] = data.trophies
  const guide = {
    ...(data.guide as GuideDetail),
    milestones: [
      {
        after: story.name,
        tips: [
          {
            kind: 'warning',
            trophy: other.name,
            text: 'Eletrocute 50 inimigos.',
            where: 'Arena final',
            steps: ['Atire nos barris amarelos perto dos inimigos.'],
          },
        ],
      },
    ],
  }
  const open = {
    ...data,
    guide,
    trophies: data.trophies.map((t) => ({ ...t, earned: false, earnedAt: undefined })),
  }
  const chapters = renderApp(<RoadmapChapters game={open} />).container
  expect(chapters.textContent).toContain(`Para o troféu ${other.name}`)
  // What the trophy asks, in grey beside its name; a secret one keeps it to itself.
  expect(chapters.querySelector('.roadmap-tip-trophy small')?.textContent).toBe(
    ` (${other.detail.replace(/\.$/, '')})`,
  )
  cleanup()
  focus(open, story.name)
  expect(advice()).toContain(`Para o troféu ${other.name}`)
  cleanup()
  focus(open, other.name)
  expect(advice()).not.toContain('Para o troféu')
})

test('the online note shows only when the trophy has no tip of its own', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const online = [
    { trophy: first.name, what: 'Conecte-se e publique um pedido.', boostable: false },
  ]
  const read = (guide: GuideDetail) => {
    const view = focus(pendingFirst(data, guide), first.name)
    const text = advice()
    view.unmount()
    return text
  }
  const base = { ...(data.guide as GuideDetail), onlineTrophies: online }
  expect(read({ ...base, tricks: [] })).toContain('Objetivo online')
  const withTip = read({
    ...base,
    tricks: [{ trophy: first.name, trick: 'Esse troféu é online.\n\nPublique um pedido.' }],
  })
  expect(withTip).not.toContain('Objetivo online')
  expect(withTip).toContain('Publique um pedido.')
})

test('a trick with an intro and steps in sequence shows the intro apart and numbers the steps', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const trick =
    'Esse troféu é das maestrias: compre as três habilidades dos seis ramos.\n\nPegue 165 dos 200 pontos.\nConfira o total em Sophia > Artefatos.\nCompre tudo em Sophia > Habilidades.'
  const guide = { ...(data.guide as GuideDetail), tricks: [{ trophy: first.name, trick }] }
  const { container } = focus(pendingFirst(data, guide), first.name)
  expect(container.querySelector('.roadmap-trick-intro')?.textContent).toBe(
    'Esse troféu é das maestrias: compre as três habilidades dos seis ramos.',
  )
  const steps = [...container.querySelectorAll('.roadmap-steps > li')].map((li) => li.textContent)
  expect(steps).toEqual([
    'Pegue 165 dos 200 pontos.',
    'Confira o total em Sophia > Artefatos.',
    'Compre tudo em Sophia > Habilidades.',
  ])
})

test('a trick written as paragraphs opens with its intro set apart, and the rest reads as paragraphs', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const trick =
    'Esse troféu é online e sai com a primeira doação.\n\nDoe uma arma no armário compartilhado de um terminal.\n\nO troféu pipoca na hora.'
  const guide = { ...(data.guide as GuideDetail), tricks: [{ trophy: first.name, trick }] }
  const { container } = focus(pendingFirst(data, guide), first.name)
  expect(container.querySelector('.roadmap-trick-intro')?.textContent).toBe(
    'Esse troféu é online e sai com a primeira doação.',
  )
  expect(container.querySelector('.roadmap-steps')).toBeNull()
  const paragraphs = [...container.querySelectorAll('.roadmap-advice-main > p')].map(
    (p) => p.textContent,
  )
  expect(paragraphs).toContain('Doe uma arma no armário compartilhado de um terminal.')
  expect(paragraphs).toContain('O troféu pipoca na hora.')
})

test('a trick of several lines reads as numbered steps, and the player can say whether it helped', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const guide = {
    ...(data.guide as GuideDetail),
    tricks: [
      { trophy: first.name, trick: 'Vá até a ponte.\nSegure o botão.\n\nO troféu sai na hora.' },
    ],
  }
  const { container } = focus(pendingFirst(data, guide), first.name)
  const steps = [...container.querySelectorAll('.roadmap-steps > li')].map((li) => li.textContent)
  expect(steps).toEqual(['Vá até a ponte.', 'Segure o botão.', 'O troféu sai na hora.'])
  const rating = screen.getByRole('group', { name: 'Essa dica ajudou?' })
  expect(container.querySelector('.roadmap-rate')?.getAttribute('data-trophy')).toBe(
    `${first.groupId}:${first.id}`,
  )
  const yes = within(rating).getByRole('button', { name: 'Sim' })
  expect(yes.dataset.rate).toBe('yes')
  fireEvent.click(yes)
  expect(container.querySelector('.roadmap-rate [role="status"]')?.textContent).toBe(
    'Valeu! Isso ajuda a melhorar as dicas.',
  )
  expect(screen.queryByRole('group', { name: 'Essa dica ajudou?' })).toBeNull()
})

test('a dislike counts at once, then asks why, and Other opens a short note', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const guide = {
    ...(data.guide as GuideDetail),
    tricks: [{ trophy: first.name, trick: 'Vá até a ponte.\nSegure o botão.' }],
  }
  const { container } = focus(pendingFirst(data, guide), first.name)
  const rate = () => container.querySelector('.roadmap-rate') as HTMLElement
  fireEvent.click(within(rate()).getByRole('button', { name: 'Não' }))
  const why = within(rate()).getByRole('group', { name: 'Valeu! O que faltou?' })
  expect(
    within(why)
      .getAllByRole('button')
      .map((b) => b.dataset.reason),
  ).toEqual(['detail', 'wrong', 'unclear', 'other'])
  fireEvent.click(within(why).getByRole('button', { name: 'Outro' }))
  const field = within(rate()).getByRole('textbox', { name: 'Conte o que faltou' })
  const send = within(rate()).getByRole('button', { name: 'Enviar' }) as HTMLButtonElement
  expect(send.disabled).toBe(true)
  fireEvent.change(field, { target: { value: 'Não diz em qual capítulo' } })
  expect(send.disabled).toBe(false)
  fireEvent.click(send)
  expect(rate().querySelector('[role="status"]')?.textContent).toBe(
    'Valeu! Isso ajuda a melhorar as dicas.',
  )
})

test('a reason other than Other closes the rating with thanks', () => {
  const data = routeGame()
  const first = data.trophies[0]
  const guide = {
    ...(data.guide as GuideDetail),
    tricks: [{ trophy: first.name, trick: 'Vá até a ponte.\nSegure o botão.' }],
  }
  const { container } = focus(pendingFirst(data, guide), first.name)
  const rate = () => container.querySelector('.roadmap-rate') as HTMLElement
  fireEvent.click(within(rate()).getByRole('button', { name: 'Não' }))
  fireEvent.click(within(rate()).getByRole('button', { name: 'Está errada' }))
  expect(rate().querySelector('[role="status"]')?.textContent).toBe(
    'Valeu! Isso ajuda a melhorar as dicas.',
  )
  expect(within(rate()).queryByRole('textbox')).toBeNull()
})

test('with places in the guide, a trophy says when it falls instead of leaving a gap', () => {
  const base = routeGame(['Primeiro Passo', 'Segundo Ato'])
  const data: CurrentGame = {
    ...base,
    guide: {
      ...(base.guide as GuideDetail),
      storyline: { unit: 'chapter', total: 3 },
      trophyPlaces: [
        { trophy: 'Primeiro Passo', from: 1 },
        { trophy: 'Mira Certeira', from: 1 },
        { trophy: 'Segundo Ato', from: 2 },
        { trophy: 'Terceiro Ato', from: 3 },
        { trophy: 'Colecionador', from: 1, to: 3 },
      ],
      trophyKinds: [
        { trophy: 'Terceiro Ato', kind: 'natural' },
        { trophy: 'Colecionador', kind: 'grind' },
      ],
    },
  }
  const when = () => document.querySelector('.roadmap-when')?.textContent
  const players = () => document.querySelector('.roadmap-players')?.textContent
  const at = (d: CurrentGame, name: string) => {
    cleanup()
    return focus(d, name)
  }
  at(data, 'Terceiro Ato')
  // Where the player is now stays unsaid: their trophies only say where they have been at least.
  expect(when()).toBe('Você ganha seguindo a história, no capítulo 3.')
  // A story trophy with no tip of its own shows what its stretch holds (a collectible after it).
  expect(document.querySelector('#roadmap-advice')?.textContent).toContain(
    'Pra aproveitar depois deste troféu',
  )
  at(data, 'Mira Certeira')
  expect(when()).toBe(
    'Acontecia no capítulo 1, que ficou para trás. Dá para voltar pela seleção de capítulos.',
  )
  at(data, 'Colecionador')
  expect(when()).toBe('Dá para fazer do capítulo 1 ao 3.')
  // A trophy the guide does not place, and that does not come by itself, has no line.
  at(data, 'Perito')
  expect(when()).toBeUndefined()
  expect(document.querySelector('#roadmap-advice .roadmap-ask')).toBeTruthy()
  // A long trophy whose end nobody states says only where it can start.
  const guide = data.guide as GuideDetail
  at(
    { ...data, guide: { ...guide, trophyPlaces: [{ trophy: 'Colecionador', from: 2 }] } },
    'Colecionador',
  )
  expect(when()).toBe('Dá para começar no capítulo 2.')
  // With enough players who earned it, where it usually closes.
  at(
    {
      ...data,
      guide: {
        ...guide,
        trophyPlaces: [{ trophy: 'Colecionador', from: 2 }],
        trophySteps: [{ trophy: 'Colecionador', step: 3, players: 4 }],
      },
    },
    'Colecionador',
  )
  // The guide says when it opens; where players got it is a line of its own.
  expect(when()).toBe('Dá para começar no capítulo 2.')
  expect(players()).toBe('Quem já fez costuma fechar no capítulo 3 · 4 jogadores')
  // Any trophy that is not a story one says where players usually got it; a story one does not.
  const withPlayers = {
    ...data,
    guide: {
      ...guide,
      trophySteps: [
        { trophy: 'Colecionador', step: 3, players: 5 },
        { trophy: 'Mira Certeira', step: 2, players: 6 },
        { trophy: 'Primeiro Passo', step: 3, players: 6 },
      ],
    },
  }
  at(withPlayers, 'Colecionador')
  expect(when()).toBe('Dá para fazer do capítulo 1 ao 3.')
  expect(players()).toBe('Quem já fez costuma conseguir no capítulo 3 · 5 jogadores')
  at(withPlayers, 'Mira Certeira')
  expect(players()).toBe('Quem já fez costuma conseguir no capítulo 2 · 6 jogadores')
})

test('with a graph in the guide, a trophy says what it still depends on and until when', () => {
  const base = routeGame(['Primeiro Passo'])
  const data: CurrentGame = {
    ...base,
    guide: {
      ...(base.guide as GuideDetail),
      trophyGraph: {
        nodes: [
          { id: 'ponte', label: 'Missão da ponte' },
          { id: 'norte', label: 'linha do norte' },
          { id: 'sul', label: 'linha do sul' },
          { id: 'final', label: 'Último capítulo' },
          { id: 'terceiro', label: 'Terceiro Ato', trophy: 'Terceiro Ato' },
          { id: 'colecionador', label: 'Colecionador', trophy: 'Colecionador' },
        ],
        edges: [
          { from: 'ponte', to: 'terceiro', kind: 'unlocks' },
          { from: 'norte', to: 'colecionador', kind: 'anyOf' },
          { from: 'sul', to: 'colecionador', kind: 'anyOf' },
          { from: 'final', to: 'terceiro', kind: 'closes' },
        ],
      },
    },
  }
  const needs = (name: string) => {
    cleanup()
    focus(data, name)
    return document.querySelector('.roadmap-needs')?.textContent
  }
  expect(needs('Terceiro Ato')).toBe('Antes, passe por Missão da ponte. Só dá até Último capítulo.')
  expect(needs('Colecionador')).toBe('Antes, passe por linha do norte ou linha do sul.')
  expect(needs('Perito')).toBeUndefined()
})
