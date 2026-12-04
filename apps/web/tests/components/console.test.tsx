import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { fireEvent, screen } from '@testing-library/react'
import { SAMPLE_DATA, SAMPLE_ME } from '../../src/app/app-state'
import { Console } from '../../src/components/console'
import { rankingData } from '../../src/components/game-cards.stories'
import { currentData } from '../../src/components/nexo-brief.stories'
import { profileData } from '../../src/pages/profile.stories'
import { mockApi, renderApp } from '../support/web'

beforeEach(() => {
  mockApi({ '/api/profile': profileData })
})

afterEach(() => mock.restore())

const data = { ...SAMPLE_DATA, current: currentData, ranking: rankingData }
const title = () => screen.getByRole('heading', { level: 2 }).textContent
const path = () => screen.getByTestId('location').textContent

test('the game played comes first, then the radar, then the platinums', async () => {
  renderApp(<Console data={data} />)
  expect(title()).toBe(currentData.name)
  expect(screen.getByText('Jogando agora')).toBeTruthy()
  expect(await screen.findByText('Platinados')).toBeTruthy()
})

test('the arrows move along the shelf; a second press on the focused cover opens the game', () => {
  renderApp(<Console data={data} />)
  const first = screen.getByRole('button', { name: currentData.name })
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  expect(title()).toBe(rankingData[1].name)
  expect(screen.getByText('No radar da platina')).toBeTruthy()
  const second = screen.getByRole('button', { name: rankingData[1].name })
  fireEvent.click(second)
  expect(path()).toBe(
    `/title/game/${encodeURIComponent(rankingData[1].game.replace(/^game:/, ''))}`,
  )
})

test('the game played opens on its own screen', () => {
  renderApp(<Console data={data} />)
  fireEvent.click(screen.getByRole('button', { name: /Abrir jogo/ }))
  expect(path()).toBe('/game')
})

test('nothing played and nothing in progress: how to start', () => {
  mockApi({ '/api/profile': { ...profileData, platinums: [] } })
  renderApp(<Console data={{ ...SAMPLE_DATA, current: null, ranking: [] }} />)
  expect(screen.getByText('Jogue algo na PSN e ele aparece aqui, com a arte do jogo.')).toBeTruthy()
})

for (const includeDlcProgress of [false, true]) {
  test(`current console follows saved DLC preference ${includeDlcProgress}`, () => {
    if (!currentData.groups) throw new Error('Fixture requires trophy groups')
    const base = { ...currentData.groups.base, earned: 46, total: 46, remaining: 0 }
    const current = {
      ...currentData,
      progress: 70,
      earned: 46,
      total: 61,
      groups: { base, dlc: { ...base, earned: 0, total: 15, remaining: 15 } },
    }
    const { container } = renderApp(<Console data={{ ...data, current }} />, {
      value: { me: { ...SAMPLE_ME, includeDlcProgress } },
    })
    expect(container.querySelector('.console-progress-label')?.textContent).toContain(
      includeDlcProgress ? '75%' : '100%',
    )
    expect(container.querySelector('.console-progress-label')?.textContent).toContain(
      includeDlcProgress ? '61' : '46',
    )
  })
}

test('a player who never wrote to Nexo gets questions to start with, on the game played', () => {
  const { unmount } = renderApp(
    <Console data={{ ...data, askedNexo: false, current: { ...currentData, progress: 40 } }} />,
  )
  const first = screen.getByRole('link', { name: 'Próximo troféu fácil' })
  expect(first.getAttribute('href')).toContain('ask=next')
  expect(screen.getByRole('link', { name: 'Tem perdível?' })).toBeTruthy()
  unmount()
  renderApp(<Console data={{ ...data, askedNexo: true }} />)
  expect(screen.queryByRole('link', { name: 'Próximo troféu fácil' })).toBeNull()
})

const { focus: _focus, ...playing } = currentData
const note = {
  ...SAMPLE_DATA.tips[0],
  id: 'n1',
  kind: 'unlock' as const,
  game: { ...currentData.game },
  content: '🏆 Meu Precioso! 🏆 Coaching é pura besteira\n\nSó falta o capítulo final.',
}

test("Nexo's line is its own words, never the trophy list a notice opens with", () => {
  renderApp(
    <Console
      data={{
        ...data,
        current: { ...playing, groups: undefined, earned: 10, total: 39, progress: 26 },
        tips: [note],
      }}
    />,
  )
  expect(screen.getByText('Só falta o capítulo final.')).toBeTruthy()
  expect(screen.queryByText(/Meu Precioso/)).toBeNull()
})

test('a full list shows no old note: it says the list is complete', () => {
  renderApp(
    <Console
      data={{
        ...data,
        current: { ...playing, groups: undefined, earned: 39, total: 39, progress: 100 },
        tips: [note],
      }}
    />,
  )
  expect(screen.queryByText(/Meu Precioso|capítulo final/)).toBeNull()
  expect(screen.getByText(/Lista completa/)).toBeTruthy()
})
