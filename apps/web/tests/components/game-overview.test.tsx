import { expect, test } from 'bun:test'
import { screen } from '@testing-library/react'
import { GameLinks } from '../../src/components/game-overview'
import { current } from '../../src/fixtures'
import { mockApi, renderApp } from '../support/web'

const links = (mapCount?: number) =>
  renderApp(<GameLinks game={current} catalog={false} onOpen={() => {}} mapCount={mapCount} />)

test('a game with a map gets its row, with how many spots it has', () => {
  mockApi({ '/api/plan': { plan: null } })
  const { unmount } = links(788)
  expect(screen.getByText('788 pontos para coletar, no mapa do jogo')).toBeTruthy()
  unmount()
  links(1)
  expect(screen.getByText('1 ponto para coletar, no mapa do jogo')).toBeTruthy()
})

test('a game without a map has no map row', () => {
  mockApi({ '/api/plan': { plan: null } })
  links()
  expect(screen.queryByText('Mapa')).toBeNull()
})
