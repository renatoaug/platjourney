import { afterEach, expect, mock, test } from 'bun:test'
import { ConsoleSkeleton } from '../../src/components/console'
import { GuideSkeleton } from '../../src/components/guide'
import { JourneySkeleton } from '../../src/components/journey'
import { GoalsSkeleton } from '../../src/pages/goals'
import { mockViewport, renderApp } from '../support/web'

afterEach(() => mock.restore())

test('owned game loading draws the phone game screen: the hero, the links, then the trophy list', () => {
  mockViewport(375)
  const { container } = renderApp(<JourneySkeleton />)
  const screen = container.querySelector('.journey.is-phone[aria-busy="true"]')
  expect(screen).toBeTruthy()
  // The hero first, without the next trophy's card, which a phone does not show.
  expect(screen?.firstElementChild?.classList.contains('journey-cinema')).toBe(true)
  expect(screen?.querySelector('.journey-quest')).toBeNull()
  const body = screen?.querySelector('.journey-phone-body')
  expect(body?.querySelectorAll('.game-links .game-link').length).toBeGreaterThanOrEqual(4)
  expect(body?.lastElementChild?.classList.contains('journey-trophies')).toBe(true)
  expect(container.querySelector('.journey-wide')).toBeNull()
  expect(container.querySelector('.trophy-roadmap')).toBeNull()
  expect(container.querySelector('[role="tablist"]')).toBeNull()
  expect(container.querySelector('[role="progressbar"]')).toBeNull()
})

test('owned game loading on a large screen draws the hero with the next trophy and the tabs', () => {
  mockViewport(1280)
  const { container } = renderApp(<JourneySkeleton />)
  const wide = container.querySelector('.journey-wide-skeleton[aria-busy="true"] .journey-wide')
  expect(wide?.querySelector('.journey-cinema .journey-quest')).toBeTruthy()
  expect(wide?.querySelector('.journey-wide-tabs')).toBeTruthy()
  expect(container.querySelector('.game-links')).toBeNull()
  expect(container.querySelector('[role="progressbar"]')).toBeNull()
})

test('a phone page of the game loads as that page, not the game screen', () => {
  mockViewport(375)
  const { container } = renderApp(<JourneySkeleton />, { path: '/game?view=guide' })
  expect(container.querySelector('.journey[aria-busy="true"] .game-subpage')).toBeTruthy()
  expect(container.querySelector('.journey-cinema')).toBeNull()
  expect(container.querySelector('.game-links')).toBeNull()
})

test('interests and annual achievements load only their own tab content', () => {
  const { container, rerender } = renderApp(<GoalsSkeleton section="interests" />)
  expect(container.querySelector('.next-up')).toBeTruthy()
  expect(container.querySelector('.goal-list')).toBeTruthy()
  expect(container.querySelector('.goal-season')).toBeNull()
  expect(container.querySelector('.year-card')).toBeNull()
  rerender(<GoalsSkeleton section="goals" />)
  expect(container.querySelector('.goal-list')).toBeNull()
  expect(container.querySelector('.next-up')).toBeNull()
  expect(container.querySelector('.goal-season')).toBeTruthy()
  expect(container.querySelectorAll('.goal-month')).toHaveLength(12)
  expect(container.querySelector('.year-card')).toBeTruthy()
  expect(container.querySelectorAll('.year-month')).toHaveLength(12)
})

test('home loading reserves its actions and cover shelf without clickable fake games', () => {
  const { container } = renderApp(<ConsoleSkeleton />)
  expect(container.querySelector('.console-actions')).toBeTruthy()
  expect(container.querySelector('.console-progress')).toBeTruthy()
  expect(container.querySelectorAll('.console-cover')).toHaveLength(6)
  expect(container.querySelectorAll('button:not([disabled])')).toHaveLength(0)
})

test('guide loading reserves quick facts before its summary and matches tab order', () => {
  const { container } = renderApp(<GuideSkeleton />)
  expect(container.querySelectorAll('.quick-fact')).toHaveLength(8)
  expect(container.querySelectorAll('.quick-facts-primary .quick-fact')).toHaveLength(3)
  expect(container.querySelectorAll('.quick-facts-conditions .quick-fact')).toHaveLength(5)
  expect(
    [...container.querySelectorAll('.guide-tabs.section-tabs button')].map(
      (tab) => tab.textContent,
    ),
  ).toEqual(['Resumo', 'Roadmap', 'Macetes', 'Perdíveis', 'Glossário'])
})
