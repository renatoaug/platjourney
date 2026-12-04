import '../env.ts'
import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import * as db from '../../src/db.ts'
import {
  firstUnlocks,
  goalTargets,
  medalsOf,
  mostWanted,
  platinumsSince,
  raritiesOn,
  reactionsOn,
  unlocksSince,
} from '../../src/repository/community.ts'

afterEach(() => mock.restore())

test('the community looks each member up by index, never reading a whole table with IN', async () => {
  const q = spyOn(db, 'q').mockResolvedValue([])
  const users = ['a', 'b']
  const since = new Date('2026-12-01')
  await platinumsSince(users, since)
  await unlocksSince(users, since)
  await firstUnlocks(users, ['NPWR1'])
  await raritiesOn(['NPWR1'])
  await medalsOf(users)
  await goalTargets(users)
  await reactionsOn(['e1'], 'a')
  await mostWanted(users, 2026)
  const sql = q.mock.calls.map(([text]) => String(text))
  expect(sql.length).toBe(8)
  for (const text of sql) {
    expect(text).toStartWith('RETURN array::flatten(')
    // The lookup's first condition is `=`; a list may only narrow what that index found.
    expect(text).not.toMatch(/WHERE \w+ IN \$/)
  }
})

test('the most wanted games count each player once across the per-player lookups', async () => {
  spyOn(db, 'q').mockResolvedValue([
    { game: '1', name: 'Days Gone', cover: null },
    { game: '2', name: 'Inside', cover: 'c' },
    { game: '1', name: 'Days Gone', cover: null },
  ])
  expect(await mostWanted(['a', 'b'], 2026)).toEqual([
    { game: '1', name: 'Days Gone', coverUrl: null, players: 2 },
    { game: '2', name: 'Inside', coverUrl: 'c', players: 1 },
  ])
})
