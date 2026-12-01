import { afterEach, expect, mock, test } from 'bun:test'
import { screen } from '@testing-library/react'
import { JourneyCampaign } from '../../src/components/journey-campaign'
import { NextTrophy } from '../../src/components/next-trophy'
import { routeGame } from '../../src/fixtures/route'
import { setLocale } from '../../src/i18n/i18n'
import type { Trophy } from '../../src/lib/types'
import { mockApi, renderApp } from '../support/web'

// Every trophy of the route, with an English name and description as PSN sends them.
const english = (t: Trophy): Trophy => ({
  ...t,
  nameEn: `${t.name} (EN)`,
  detailEn: `${t.detail} (EN)`,
})

afterEach(() => {
  mock.restore()
  setLocale('pt-BR', { persist: false })
})

test('the journey names its trophies in English for a player reading English', () => {
  setLocale('en', { persist: false })
  mockApi({ '/api/plan': { plan: null } })
  const game = routeGame(['Primeiro Passo'])
  const trophies = game.trophies.map(english)
  const { container } = renderApp(
    <JourneyCampaign game={{ ...game, trophies, focus: game.focus && { ...game.focus } }} />,
  )
  const names = [...container.querySelectorAll('.road-stop')].map((x) =>
    x.getAttribute('aria-label'),
  )
  expect(names.length).toBeGreaterThan(0)
  for (const name of names) expect(name).toMatch(/\(EN\)$/)
  expect(container.querySelector('.roadmap-destination h3')?.textContent).toEndWith('(EN)')
  // Not even the chapter headings, which the guide writes with the pt-BR name.
  expect(container.textContent).not.toMatch(/(Primeiro Passo|Segundo Ato)(?! \(EN\))/)
})

test('the next trophy card reads English too', () => {
  setLocale('en', { persist: false })
  mockApi({ '/api/plan': { plan: null } })
  const trophy = {
    id: 2,
    name: 'Marcando o gol',
    nameEn: 'Scoring',
    detail: 'Vença uma corrida',
    detailEn: 'Win a race',
    type: 'bronze',
    earned: false,
    earnedRate: 40,
    groupId: 'default',
  } as Trophy
  renderApp(<NextTrophy trophies={[trophy]} game="game:1" />)
  expect(screen.getAllByText('Scoring')).toHaveLength(1)
  expect(screen.getAllByText('Win a race')).toHaveLength(1)
  expect(screen.queryByText('Marcando o gol')).toBeNull()
})
