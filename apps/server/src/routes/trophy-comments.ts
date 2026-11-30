import { config } from '../config.ts'
import { isDemo } from '../demo.ts'
import { json, readBody } from '../http.ts'
import { secureUrl } from '../psn.ts'
import {
  addTrophyComment,
  commentsToday,
  DAILY_LIMIT,
  deleteTrophyComment,
  MAX_TEXT,
  reportTrophyComment,
  trophyComments,
} from '../repository/trophy-comment.ts'
import type { ApiHandler } from './api.ts'

// A trophy as PSN names it: its list (NPWR12345_00) and its id on that list.
const NP = /^NPWR\d{5}_\d{2}$/
const COMMENT_ID = /^[a-z0-9]{1,40}$/

const trophyOf = (np: unknown, trophy: unknown) =>
  typeof np === 'string' && NP.test(np) && Number.isInteger(Number(trophy)) && Number(trophy) >= 0
    ? { np, trophy: Number(trophy) }
    : null

const list = async (me: string, np: string, trophy: number) =>
  (await trophyComments(me, np, trophy)).map((c) => ({
    ...c,
    author: { ...c.author, avatarUrl: secureUrl(c.author.avatarUrl) },
  }))

const ROUTES: Record<string, ApiHandler> = {
  // ?np=NPWR…&trophy=12: what players wrote under that trophy, newest first.
  'GET /api/trophy-comments': async ({ res, url, me }) => {
    const at = trophyOf(url.searchParams.get('np'), url.searchParams.get('trophy'))
    if (!at) return json(res, 400, { error: 'trophy required' })
    return json(res, 200, { comments: await list(me.id, at.np, at.trophy) })
  },
  // { np, trophy, text }: a comment under the trophy. The demo only reads.
  'POST /api/trophy-comments': async ({ req, res, me }) => {
    if (isDemo(me)) return json(res, 403, { error: 'demo' })
    const { np, trophy, text } = await readBody(req)
    const at = trophyOf(np, trophy)
    const body = typeof text === 'string' ? text.trim() : ''
    if (!at || !body || body.length > MAX_TEXT) return json(res, 400, { error: 'invalid' })
    if ((await commentsToday(me.id)) >= DAILY_LIMIT) return json(res, 429, { error: 'daily limit' })
    await addTrophyComment(me.id, at.np, at.trophy, body)
    return json(res, 200, { comments: await list(me.id, at.np, at.trophy) })
  },
  // { id }: deletes the player's own comment.
  'POST /api/trophy-comments/delete': async ({ req, res, me }) => {
    if (isDemo(me)) return json(res, 403, { error: 'demo' })
    const { id } = await readBody(req)
    if (typeof id !== 'string' || !COMMENT_ID.test(id)) return json(res, 400, { error: 'invalid' })
    await deleteTrophyComment(me.id, id)
    return json(res, 200, { ok: true })
  },
  // { id }: reports someone else's comment, once.
  'POST /api/trophy-comments/report': async ({ req, res, me }) => {
    if (isDemo(me)) return json(res, 403, { error: 'demo' })
    const { id } = await readBody(req)
    if (typeof id !== 'string' || !COMMENT_ID.test(id)) return json(res, 400, { error: 'invalid' })
    await reportTrophyComment(me.id, id)
    return json(res, 200, { ok: true })
  },
}

// Turned off on this instance, every route answers as if it did not exist.
export const TROPHY_COMMENT_ROUTES: Record<string, ApiHandler> = Object.fromEntries(
  Object.entries(ROUTES).map(([route, handler]) => [
    route,
    (ctx) => (config.trophyComments ? handler(ctx) : json(ctx.res, 404, { error: 'not found' })),
  ]),
)
