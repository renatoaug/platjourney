import { afterEach, expect, setSystemTime, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import { PlanBuilding } from '../../src/components/plan-building'

afterEach(() => setSystemTime())

const stageNow = () => screen.getByRole('listitem', { current: 'step' }).textContent

test('the stages tick off with time and the last one waits for the route', async () => {
  const start = new Date('2026-11-30T12:00:00Z')
  setSystemTime(start)
  render(<PlanBuilding minutes={60} trophies={[{ iconUrl: 'a.png', type: 'gold' }]} />)
  expect(screen.getByText('Montando o roteiro de 1h…')).toBeTruthy()
  expect(stageNow()).toBe('Lendo onde você está no jogo')
  const at = async (seconds: number) => {
    setSystemTime(new Date(start.getTime() + seconds * 1000))
    await act(() => new Promise((r) => setTimeout(r, 1100)))
  }
  await at(3)
  expect(stageNow()).toBe('Calculando a chance de cada troféu')
  expect(screen.getByText('00:03')).toBeTruthy()
  await at(15)
  expect(stageNow()).toBe('Escolhendo o que cabe em 1h')
  // Long past the last stage's start it stays on, never ticked off before the route arrives.
  await at(120)
  expect(stageNow()).toBe('Escrevendo como fazer cada um')
})

test("the reel shows the game's trophies, or the tiers' medals without them", () => {
  const { container, unmount } = render(
    <PlanBuilding minutes={30} trophies={[{ iconUrl: 'a.png', type: 'gold' }]} />,
  )
  expect(container.querySelectorAll('.scan-cell img[src="a.png"]').length).toBeGreaterThan(0)
  unmount()
  const medals = render(<PlanBuilding minutes={30} />).container
  expect(medals.querySelectorAll('.scan-cell .trophy-medal').length).toBeGreaterThan(0)
})
