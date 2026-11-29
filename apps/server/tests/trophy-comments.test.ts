import './env.ts'
import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { Readable } from 'node:stream'
import { config } from '../src/config.ts'
import * as db from '../src/db.ts'
import * as repo from '../src/repository/trophy-comment.ts'
import { TROPHY_COMMENT_ROUTES } from '../src/routes/trophy-comments.ts'
import { makeUser } from './api-fixtures.ts'

async function call(key: string, opts: { url?: string; body?: unknown; demo?: boolean } = {}) {
  let status = 0
  let body: Record<string, unknown> = {}
  const res = {
    setHeader() {},
    writeHead(code: number) {
      status = code
      return res
    },
    end(raw: string) {
      body = JSON.parse(raw)
    },
  }
  const me = makeUser(opts.demo ? { psn_online_id: 'demo', demo: true } : {})
  await TROPHY_COMMENT_ROUTES[key]({
    req: Object.assign(Readable.from([JSON.stringify(opts.body ?? {})]), { headers: {} }),
    res,
    url: new URL(`http://x${opts.url ?? '/'}`),
    me,
  } as never)
  return { status, body }
}

const comment = {
  id: 'c1',
  text: 'Vá pelo portão E3.',
  at: '2026-11-28T12:00:00Z',
  author: { onlineId: 'Ana', avatarUrl: 'http://img.example/a.png' },
  mine: false,
  reported: false,
}

beforeEach(() => {
  config.trophyComments = true
  spyOn(repo, 'trophyComments').mockResolvedValue([comment])
  spyOn(repo, 'commentsToday').mockResolvedValue(0)
})
afterEach(() => {
  mock.restore()
  config.trophyComments = false
})

test('turned off on the instance, every route answers as if it did not exist', async () => {
  config.trophyComments = false
  const add = spyOn(repo, 'addTrophyComment')
  for (const key of Object.keys(TROPHY_COMMENT_ROUTES)) {
    const r = await call(key, { url: '/?np=NPWR12345_00&trophy=3', body: { id: 'c1', text: 'oi' } })
    expect(r.status).toBe(404)
  }
  expect(add).not.toHaveBeenCalled()
})

test("a trophy's comments come with the author's picture over https", async () => {
  const { status, body } = await call('GET /api/trophy-comments', {
    url: '/api/trophy-comments?np=NPWR12345_00&trophy=3',
  })
  expect(status).toBe(200)
  expect(body.comments).toEqual([
    { ...comment, author: { onlineId: 'Ana', avatarUrl: 'https://img.example/a.png' } },
  ])
  expect((repo.trophyComments as ReturnType<typeof spyOn>).mock.calls[0].slice(1)).toEqual([
    'NPWR12345_00',
    3,
  ])
})

test('a trophy is a PSN list and an id', async () => {
  for (const url of ['/?np=game:1&trophy=3', '/?np=NPWR12345_00&trophy=x', '/?trophy=3'])
    expect((await call('GET /api/trophy-comments', { url })).status).toBe(400)
})

test('a comment is written trimmed, and the trophy comes back with it', async () => {
  const add = spyOn(repo, 'addTrophyComment').mockResolvedValue(undefined)
  const { status, body } = await call('POST /api/trophy-comments', {
    body: { np: 'NPWR12345_00', trophy: 3, text: '  Funcionou pra mim.  ' },
  })
  expect(status).toBe(200)
  expect(add.mock.calls[0].slice(1)).toEqual(['NPWR12345_00', 3, 'Funcionou pra mim.'])
  expect(body.comments).toHaveLength(1)
})

test('an empty or too long comment, the demo and a full day are refused', async () => {
  const add = spyOn(repo, 'addTrophyComment').mockResolvedValue(undefined)
  const send = (text: string, demo = false) =>
    call('POST /api/trophy-comments', {
      body: { np: 'NPWR12345_00', trophy: 3, text },
      demo,
    })
  expect((await send('   ')).status).toBe(400)
  expect((await send('x'.repeat(repo.MAX_TEXT + 1))).status).toBe(400)
  expect((await send('oi', true)).status).toBe(403)
  spyOn(repo, 'commentsToday').mockResolvedValue(repo.DAILY_LIMIT)
  expect((await send('oi')).status).toBe(429)
  expect(add).not.toHaveBeenCalled()
})

test('deleting and reporting take a comment id, and the demo does neither', async () => {
  const del = spyOn(repo, 'deleteTrophyComment').mockResolvedValue(undefined)
  const report = spyOn(repo, 'reportTrophyComment').mockResolvedValue(undefined)
  expect((await call('POST /api/trophy-comments/delete', { body: { id: 'c1' } })).status).toBe(200)
  expect((await call('POST /api/trophy-comments/report', { body: { id: 'c1' } })).status).toBe(200)
  expect(del.mock.calls[0][1]).toBe('c1')
  expect(report.mock.calls[0][1]).toBe('c1')
  expect((await call('POST /api/trophy-comments/report', { body: { id: 'a:b' } })).status).toBe(400)
  expect(
    (await call('POST /api/trophy-comments/delete', { body: { id: 'c1' }, demo: true })).status,
  ).toBe(403)
})

test('only visible comments are read, and reports hide one at three', async () => {
  mock.restore()
  const q = spyOn(db, 'q').mockResolvedValue([] as never)
  await repo.trophyComments('user:1', 'NPWR12345_00', 3)
  expect(q.mock.calls[0][0]).toContain('hidden = false')
  await repo.reportTrophyComment('user:1', 'c1')
  expect(q.mock.calls[1][0]).toContain("hidden_by = 'reports'")
  expect(q.mock.calls[1][1]).toMatchObject({ hideAt: 3 })
})
