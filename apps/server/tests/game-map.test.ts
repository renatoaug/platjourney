import './env.ts'
import { afterEach, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { config } from '../src/config.ts'
import { mapSummary } from '../src/game-map.ts'

const before = { dir: config.mapsDir, url: config.mapsUrl }
afterEach(() => {
  config.mapsDir = before.dir
  config.mapsUrl = before.url
})

const point = (id: string, category: string, detail?: string) => ({
  id,
  category,
  lng: 0,
  lat: 0,
  ...(detail ? { detail: { en: detail, 'pt-BR': detail } } : {}),
})

test("a category's spots are grouped by the set their text names first, smallest first", async () => {
  const dir = mkdtempSync(join(tmpdir(), 'maps-'))
  mkdirSync(join(dir, '52189'))
  const points = [
    point('c1', 'cards', 'Backyard Wrestling'),
    point('c2', 'cards', 'Backyard Wrestling · Grassrivers, in a shack'),
    point('c3', 'cards', 'Delights Dancers'),
    point('c4', 'cards', 'Delights Dancers'),
    point('c5', 'cards', 'Delights Dancers · Bonanza'),
    point('c6', 'cards', 'One of a kind'),
    point('w1', 'waink'),
    point('w2', 'waink'),
  ]
  writeFileSync(
    join(dir, '52189', 'map.json'),
    JSON.stringify({
      categories: [
        { id: 'cards', name: { 'pt-BR': 'Cartas' }, icon: 'cards', trophy: "Don't Touch My Deck" },
        { id: 'waink', name: { 'pt-BR': 'WAiNK' }, icon: 'map' },
      ],
      points,
    }),
  )
  config.mapsUrl = null
  config.mapsDir = dir
  const summary = await mapSummary('game:52189', 'pt-BR')
  expect(summary?.categories).toEqual([
    {
      name: 'Cartas',
      count: 6,
      trophy: "Don't Touch My Deck",
      groups: [
        { name: 'Backyard Wrestling', count: 2 },
        { name: 'Delights Dancers', count: 3 },
      ],
    },
    { name: 'WAiNK', count: 2 },
  ])
})
