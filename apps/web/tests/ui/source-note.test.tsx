import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SourceNote, splitSource } from '../../src/ui/source-note'

test('a source note shows where the advice came from', () => {
  render(<SourceNote text="Fonte: Trophy Guides" />)
  expect(screen.getByText('Fonte: Trophy Guides')).toBeTruthy()
})

test('splitSource takes the trailing "Fonte:" line off the answer', () => {
  expect(splitSource('Faça assim.\n\nFontes: Trophy Guides e Platinum Forum  ')).toEqual([
    'Faça assim.',
    'Fontes: Trophy Guides e Platinum Forum',
  ])
  expect(splitSource('Sem fonte.')).toEqual(['Sem fonte.', null])
  expect(splitSource()).toEqual(['', null])
})

test('a cited source links to its page or video minute, https only, in a new tab', () => {
  render(
    <SourceNote text="Fonte: [Canal Exemplo](https://www.youtube.com/watch?v=a&t=9s), [X](http://x.example) e Wiki" />,
  )
  const link = screen.getByRole('link', { name: 'Canal Exemplo' })
  expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=a&t=9s')
  expect(link.getAttribute('target')).toBe('_blank')
  expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(screen.getByText(/\[X\]\(http:\/\/x\.example\) e Wiki/)).toBeTruthy()
})

test('a source line followed by the link to the map still becomes the note, and the link stays', () => {
  const answer =
    'Zere um fliperama.\n\nFonte: [PowerPyx](https://www.powerpyx.com/gta)\n\n[Ver no mapa: Fliperamas (31)](/title/game/52189?view=map)'
  expect(splitSource(answer)).toEqual([
    'Zere um fliperama.\n\n[Ver no mapa: Fliperamas (31)](/title/game/52189?view=map)',
    'Fonte: [PowerPyx](https://www.powerpyx.com/gta)',
  ])
  expect(splitSource('Zere um fliperama.\n\n[Abrir o mapa](/title/game/52189?view=map)')).toEqual([
    'Zere um fliperama.\n\n[Abrir o mapa](/title/game/52189?view=map)',
    null,
  ])
})
