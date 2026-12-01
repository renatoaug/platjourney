import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, screen, within } from '@testing-library/react'
import { Journey, JourneySkeleton } from '../../src/components/journey'
import { JourneyCampaign } from '../../src/components/journey-campaign'
import { JourneyWide } from '../../src/components/journey-wide'
import { campaignGame } from '../../src/fixtures/campaign'
import { Language } from '../../src/i18n/i18n'
import { setLocale } from '../../src/i18n/locale'
import {
  campaignOrder,
  campaignPanels,
  campaignTrack,
  trophyKey,
} from '../../src/lib/campaign-track'
import { Game } from '../../src/pages/game'
import { mockApi, renderApp } from '../support/web'

afterEach(() => mock.restore())

function viewport(width: number, reduced = true) {
  spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: query.includes('reduced-motion')
      ? reduced
      : width >= Number(query.match(/min-width: (\d+)/)?.[1] ?? Infinity),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
  }))
}

for (const width of [375, 760, 761, 820, 1280]) {
  test(`owned journey uses the phone tree only through 760px (${width})`, async () => {
    viewport(width)
    mockApi({})
    const { container } = renderApp(<Journey game={campaignGame} plan={<p>Session content</p>} />)
    await act(async () => {})
    const wide = width >= 761
    // The same hero either way; the tabs and the page body only on a large screen.
    expect(container.querySelector('.journey-cinema')).toBeTruthy()
    expect(!!container.querySelector('.journey-wide')).toBe(wide)
    expect(!!container.querySelector('.journey.is-phone')).toBe(!wide)
    expect(!!container.querySelector('.game-links')).toBe(!wide)
    // A phone lists the trophies on the game screen; a large screen opens on the journey.
    expect(!!container.querySelector('#journey-trophies')).toBe(!wide)
    expect(!!container.querySelector('.journey-campaign .journey-road')).toBe(wide)
    if (wide) {
      const nav = screen.getByRole('navigation', { name: 'Páginas do jogo' })
      expect(
        within(nav)
          .getAllByRole('button')
          .map((b) => b.textContent?.replace(/^\d|\d+$/g, '')),
      ).toEqual(['Jornada', 'Guia', 'Troféus', 'Sessão', 'Sobre'])
      expect(
        within(nav)
          .getByRole('button', { name: /Jornada$/ })
          .getAttribute('aria-current'),
      ).toBe('page')
      fireEvent.click(within(nav).getByRole('button', { name: /Sessão$/ }))
      expect(screen.getByText('Session content')).toBeTruthy()
      expect(screen.getByTestId('location').textContent).toContain('view=session')
      fireEvent.click(within(nav).getByRole('button', { name: /Troféus/ }))
      expect(container.querySelector('#journey-trophies .trophy-rows')).toBeTruthy()
    } else {
      fireEvent.click(screen.getByRole('button', { name: /^Jornada da platina/ }))
      expect(screen.getByTestId('location').textContent).toContain('view=journey')
      expect(container.querySelector('.game-subpage .journey-campaign')).toBeTruthy()
      expect(container.querySelector('.journey-cinema')).toBeNull()
    }
  })
}

for (const width of [760, 820]) {
  test(`a catalog game shares the layout, with totals and its actions in the hero (${width})`, async () => {
    viewport(width)
    mockApi({})
    // A catalog list: nothing earned, no counters.
    const game = {
      ...campaignGame,
      trophies: campaignGame.trophies.map((t) => ({
        ...t,
        earned: false,
        earnedAt: undefined,
        progressValue: null,
      })),
    }
    const { container } = renderApp(
      <Journey game={game} catalog={<button type="button">Save</button>} />,
    )
    await act(async () => {})
    expect(!!container.querySelector('.journey-wide')).toBe(width >= 761)
    expect(container.querySelector('.journey-cinema-cta')?.textContent).toBe('Save')
    // Nothing of the player's: no ring, no status, no chapter, no next trophy.
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(container.querySelector('.journey-hud.is-totals')).toBeTruthy()
    expect(container.querySelector('.journey-cinema-kicker small')).toBeNull()
    expect(container.querySelector('.journey-cinema-position')).toBeNull()
    expect(container.querySelector('.journey-quest')).toBeNull()
    const slots = [...container.querySelectorAll('.journey-loot dd')].map((x) => x.textContent)
    expect(slots).toHaveLength(4)
    expect(slots.every((x) => /^\d+$/.test(x ?? ''))).toBe(true)
    if (width >= 761) {
      const nav = screen.getByRole('navigation', { name: 'Páginas do jogo' })
      expect(within(nav).queryByRole('button', { name: /Sessão$/ })).toBeNull()
      // The journey tab previews the road from the start: nothing behind the player.
      expect(container.querySelector('.journey-road')).toBeTruthy()
      expect(container.querySelector('.road-stop.is-behind')).toBeNull()
    } else {
      expect(screen.queryByRole('button', { name: /^Planejar sessão/ })).toBeNull()
    }
  })
}

test('hero uses real counts, position, next trophy and manual scene controls under reduced motion', () => {
  viewport(1280)
  const onTab = mock()
  const { container } = renderApp(
    <JourneyWide
      game={campaignGame}
      trophies={campaignGame.trophies}
      progress={13}
      tab="journey"
      onTab={onTab}
      hasMap={false}
    >
      Content
    </JourneyWide>,
  )
  expect(
    screen
      .getByRole('progressbar', { name: 'Progresso dos troféus' })
      .getAttribute('aria-valuenow'),
  ).toBe('13')
  expect(container.querySelector('.journey-quest h2')?.textContent).toBe(
    campaignGame.focus?.trophy?.name,
  )
  const pause = screen.getByRole('button', { name: 'Cenas manuais · movimento reduzido' })
  expect(pause.hasAttribute('disabled')).toBe(true)
  const src = container.querySelector('.journey-cinema-scenes .is-active')?.getAttribute('src')
  fireEvent.click(screen.getByRole('button', { name: 'Próxima cena' }))
  expect(
    container.querySelector('.journey-cinema-scenes .is-active')?.getAttribute('src'),
  ).not.toBe(src)
  fireEvent.click(screen.getByRole('button', { name: 'Montar sessão' }))
  expect(onTab).toHaveBeenCalledWith('session')
  expect(container.textContent).not.toContain('92%')
  expect(container.textContent).not.toContain('~25')
  expect(container.querySelectorAll('.journey-slot')).toHaveLength(4)
})

test('the road: what was earned behind the player, the suggested trophy first after them, and keyboard steps that change nothing', () => {
  viewport(1280)
  mockApi({})
  const before = structuredClone(campaignGame)
  const { container } = renderApp(<JourneyCampaign game={campaignGame} />)
  const stops = [...container.querySelectorAll<HTMLButtonElement>('.road-stop')]
  const ahead = stops.filter((x) => x.classList.contains('is-ahead'))
  expect(stops.some((x) => x.classList.contains('is-behind'))).toBe(true)
  // Earned stops come first, then the road ahead: none earned is ahead, none pending behind.
  expect(stops.indexOf(ahead[0])).toBe(stops.length - ahead.length)
  expect(ahead.some((x) => x.querySelector('.road-check'))).toBe(false)
  // The suggestion is the first stop ahead, flagged and chosen.
  const { next } = campaignOrder(campaignGame)
  expect(ahead[0].classList.contains('is-next')).toBe(true)
  expect(ahead[0].getAttribute('aria-label')).toBe(next?.name ?? null)
  expect(ahead[0].getAttribute('aria-current')).toBe('step')
  // A chapter's end is flagged only on a stop still to get.
  for (const flag of container.querySelectorAll('.road-flag.is-boss'))
    expect(flag.closest('.road-stop')?.classList.contains('is-ahead')).toBe(true)
  // Hidden trophies show their names like the others.
  const hidden = campaignGame.trophies.find((x) => x.hidden && x.groupId === 'default')
  if (hidden) expect(container.textContent).toContain(hidden.name)
  // The arrows step along the road; back to the next trophy returns to the suggestion.
  const road = screen.getByRole('toolbar', { name: 'Jornada até a platina, na ordem recomendada' })
  fireEvent.keyDown(road, { key: 'ArrowRight' })
  expect(ahead[1].getAttribute('aria-current')).toBe('step')
  fireEvent.keyDown(road, { key: 'ArrowLeft' })
  expect(ahead[0].getAttribute('aria-current')).toBe('step')
  fireEvent.click(ahead[2])
  expect(ahead[2].getAttribute('aria-current')).toBe('step')
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao próximo troféu' }))
  expect(ahead[0].getAttribute('aria-current')).toBe('step')
  expect(campaignGame).toEqual(before)
})

test('the panels under the road: along the way leaves the counters to their own panel', () => {
  viewport(1280)
  mockApi({})
  const { container } = renderApp(<JourneyCampaign game={campaignGame} />)
  const track = campaignTrack(campaignGame)
  const { counters } = campaignPanels(campaignGame)
  const counted = new Set(counters.map(trophyKey))
  const outside = track?.unplaced.filter((x) => !counted.has(trophyKey(x))) ?? []
  expect(screen.getByRole('heading', { name: 'O que sai a partir de onde você está' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Contadores' })).toBeTruthy()
  const along = [...container.querySelectorAll('details.campaign-outside')].find((x) =>
    x.querySelector('summary')?.textContent?.startsWith('Ao longo da jornada'),
  )
  if (outside.length) {
    expect(along?.querySelector('summary')?.textContent).toContain(String(outside.length))
    for (const trophy of counters) expect(along?.textContent ?? '').not.toContain(trophy.name)
  } else expect(along).toBeUndefined()
  // By chapter, below them, only when the guide has milestones.
  expect(!!container.querySelector('.roadmap-chapters')).toBe(
    !!campaignGame.guide?.milestones?.length,
  )
})

test('nothing earned: nobody behind the player, no earned count and no counters yet', () => {
  viewport(1280)
  mockApi({})
  const game = {
    ...campaignGame,
    trophies: campaignGame.trophies.map((t) => ({ ...t, earned: false, progressValue: null })),
  }
  const { container } = renderApp(<JourneyCampaign game={game} />)
  expect(container.querySelector('.road-stop.is-behind')).toBeNull()
  expect(container.querySelector('.road-check')).toBeNull()
  expect(container.querySelector('.road-section')).toBeNull()
  expect(container.querySelector('.road-count')?.textContent).not.toContain('conquistado')
  // The player stands at the start: the first stop ahead is the next one.
  expect(container.querySelector('.road-stop')?.classList.contains('is-next')).toBe(true)
  expect(
    screen.getByText('A PSN ainda não informou contadores para os objetivos pendentes.'),
  ).toBeTruthy()
})

test('dragging moves only the road and swallows the click under it; steps respect reduced motion', async () => {
  viewport(1280)
  mockApi({})
  const { container } = renderApp(<JourneyCampaign game={campaignGame} />)
  const scroll = container.querySelector<HTMLElement>('.road-scroll')
  const stops = [...container.querySelectorAll<HTMLButtonElement>('.road-stop.is-ahead')]
  const chosen = () => container.querySelector('.road-stop[aria-current="step"]')
  if (!scroll || stops.length < 3) throw new Error('road not rendered')
  scroll.setPointerCapture = mock()
  scroll.releasePointerCapture = mock()
  scroll.scrollLeft = 300
  const at = chosen()
  fireEvent.pointerDown(stops[2], { pointerType: 'mouse', pointerId: 1, button: 0, clientX: 400 })
  fireEvent.pointerMove(scroll, { pointerType: 'mouse', pointerId: 1, clientX: 300 })
  expect(scroll.scrollLeft).toBe(400)
  fireEvent.pointerUp(scroll, { pointerType: 'mouse', pointerId: 1 })
  fireEvent.click(stops[2])
  // The click that ends a drag picks nothing.
  expect(chosen()).toBe(at)
  // Once that click has passed, the drag is over: moving the pointer scrolls nothing.
  await act(() => new Promise((done) => setTimeout(done)))
  fireEvent.pointerMove(scroll, { pointerType: 'mouse', pointerId: 1, clientX: 200 })
  expect(scroll.scrollLeft).toBe(400)
  const to = spyOn(scroll, 'scrollTo')
  fireEvent.click(screen.getByRole('button', { name: 'Próximo troféu' }))
  expect(chosen()).not.toBe(at)
  expect(to.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'instant' })
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao próximo troféu' }))
  expect(chosen()).toBe(at)
  expect(to.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'instant' })
})

test('loading, failure and empty data remain explicit on wide screens', async () => {
  viewport(1280)
  const loading = renderApp(<JourneySkeleton />)
  expect(loading.container.querySelector('.journey-wide-skeleton[aria-busy="true"]')).toBeTruthy()
  expect(screen.queryByRole('progressbar')).toBeNull()
  loading.unmount()
  const failed = renderApp(<Game />, { value: { data: null, sync: 'failed' } })
  expect(
    screen.getByText('Não conseguimos atualizar sua jornada. Tente sincronizar novamente.'),
  ).toBeTruthy()
  failed.unmount()
  mockApi({})
  const empty = renderApp(
    <Journey game={{ ...campaignGame, trophies: [], guide: null, focus: null }} />,
  )
  await act(async () => {})
  expect(empty.container.querySelector('.campaign-track')).toBeNull()
  expect(empty.container.querySelector('.journey-wide')).toBeTruthy()
})

test('without story positions the same road shows, and English names translate without new data', () => {
  viewport(1280)
  mockApi({})
  const { container, unmount } = renderApp(
    <JourneyCampaign game={{ ...campaignGame, guide: null }} />,
  )
  // No places in the guide: the road in the recommended order, with no chapter bands.
  expect(container.querySelector('.journey-road .road-stop')).toBeTruthy()
  expect(container.querySelector('.road-chapter')).toBeNull()
  unmount()
  setLocale(Language.En, { persist: false })
  try {
    renderApp(<JourneyCampaign game={campaignGame} />)
    expect(screen.getByRole('heading', { name: 'Your route to platinum' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Back to the next trophy' })).toBeTruthy()
    expect(
      screen.getByRole('toolbar', { name: 'Journey to platinum, in the recommended order' }),
    ).toBeTruthy()
  } finally {
    setLocale(Language.PtBR, { persist: false })
  }
})
