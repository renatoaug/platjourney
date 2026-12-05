import './env.ts'
import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import * as aiModule from '../src/ai.ts'
import { currentTag } from '../src/costs.ts'
import { forgetHooks } from '../src/hooks.ts'
import type { GameContext } from '../src/nexo.ts'
import {
  asksWhatNow,
  proactiveTip,
  reply,
  resumeFrom,
  sittingRecap,
  trophyHelp,
  unlockReaction,
  withoutTitle,
} from '../src/nexo.ts'
import * as facts from '../src/plan-facts.ts'
import * as plugins from '../src/plugins.ts'
import * as activity from '../src/repository/activity.ts'
import { makeContext, makeTrophy, makeUser } from './fixtures.ts'

const user = makeUser()
const ctx = makeContext()
const context = {
  game: ctx.game,
  title: ctx.title,
  trophies: ctx.trophies,
  guide: null,
  groups: null,
  hoursPlayed: null,
  journeyFocus: null,
  journeyNext: null,
  includeDlcProgress: false,
  owned: true,
  locale: 'pt-BR',
}

let ai: ReturnType<typeof spyOn<typeof aiModule, 'ai'>>
let logTip: ReturnType<typeof spyOn<typeof activity, 'logTip'>>
let append: ReturnType<typeof spyOn<typeof activity, 'appendMessage'>>
let around: ReturnType<typeof spyOn<typeof plugins, 'aroundModel'>>
const tags: unknown[] = []

beforeEach(() => {
  tags.length = 0
  ai = spyOn(aiModule, 'ai').mockImplementation((async () => {
    tags.push(currentTag())
    return { text: 'Resposta' }
  }) as never)
  around = spyOn(plugins, 'aroundModel')
  logTip = spyOn(activity, 'logTip').mockResolvedValue(undefined)
  append = spyOn(activity, 'appendMessage').mockResolvedValue(undefined)
  spyOn(activity, 'recentMessages').mockResolvedValue([
    { id: 'm1', role: 'user', content: 'oi', created_at: '2026-01-01T10:00:00Z' },
    { id: 'm2', role: 'assistant', content: 'olá', created_at: '2026-01-01T10:02:00Z' },
  ])
  spyOn(activity, 'recentNotifications').mockResolvedValue([
    {
      id: 'n1',
      kind: 'unlock',
      content: 'Troféu!',
      game: ctx.game,
      read_at: null,
      created_at: '2026-01-01T10:01:00Z',
    },
    {
      id: 'n2',
      kind: 'server',
      content: 'Servidor',
      game: null,
      read_at: null,
      created_at: '2026-01-01T09:00:00Z',
    },
  ])
})

afterEach(() => {
  mock.restore()
  forgetHooks()
})

test('a start tip goes through the plugins, tagged and logged', async () => {
  expect(await proactiveTip(user, ctx)).toBe('Resposta')
  expect(around.mock.calls[0][0]).toEqual({ user, action: 'tip', game: ctx.game.id })
  expect(ai).toHaveBeenCalledWith('/nexo/tip', { kind: 'start', context })
  expect(tags[0]).toEqual({ user: 'user:u1', action: 'tip' })
  expect(logTip).toHaveBeenCalledWith('user:u1', 'start', 'Resposta', 'game:1')
  expect(append).not.toHaveBeenCalled()
})

test('a game that came with its first trophy opens with it as the title, our cheer and the next trophy', async () => {
  const started = makeContext({
    trophies: [
      makeTrophy({ id: 1, name: 'Paus e Pedras', earned: true }),
      makeTrophy({ id: 2, name: 'Pá, Pum', detail: 'Faça 50 tiros na cabeça' }),
      makeTrophy({ id: 3, name: 'Colecionador', detail: 'Ache 30 discos', progressTarget: 30 }),
    ],
    guide: {
      roadmap: [{ phase: 'Campanha', goal: '', trophies: ['Paus e Pedras', 'Pá, Pum'] }],
    } as unknown as GameContext['guide'],
  })
  ai.mockResolvedValueOnce({ text: '**Paus e Pedras**\nPlatina tranquila.' })
  const firsts = [started.trophies[0]]
  const text = await proactiveTip(user, started, undefined, undefined, undefined, firsts)
  const body = ai.mock.calls[0][1] as {
    unlocked?: unknown
    ongoing?: string[]
    focus?: { trophy?: string; detail?: string }
  }
  expect(body.unlocked).toEqual(firsts)
  expect(body.ongoing).toEqual(['Colecionador'])
  expect(body.focus).toMatchObject({ trophy: 'Pá, Pum', detail: 'Faça 50 tiros na cabeça' })
  const [title, cheer, ...rest] = text.split('\n\n')
  expect(title).toBe('🏆 **Paus e Pedras**')
  expect(cheer).not.toContain('Paus e Pedras')
  expect(rest.join('\n\n')).toBe(
    'Platina tranquila.\n\n🔁 **Pra ir fazendo ao longo da jornada**\n• **Colecionador**: Ache 30 discos',
  )
  expect(logTip).toHaveBeenCalledWith('user:u1', 'start', text, 'game:1')
})

test('an unlock reaction sends the trophies just earned, and opens with them as its title', async () => {
  const unlocked = [makeTrophy({ earned: true })]
  const text = await unlockReaction(user, ctx, unlocked)
  expect(ai).toHaveBeenCalledWith('/nexo/tip', { kind: 'unlock', context, unlocked })
  expect(text).toBe(`🏆 **${unlocked[0].name}**\n\nResposta`)
  expect(logTip).toHaveBeenCalledWith('user:u1', 'unlock', text, 'game:1')
})

test('the close of a sitting lists every trophy of it, then Nexo’s word on what comes next', async () => {
  const sitting = [
    makeTrophy({ id: 1, name: 'Primeiro', earned: true }),
    makeTrophy({ id: 2, name: 'Segundo', type: 'gold', earned: true, earnedRate: 12.5 }),
  ]
  const many = makeContext({
    trophies: [
      // Earned in an earlier sitting: this one reaches no mark.
      makeTrophy({ id: 3, name: 'Antes', earned: true }),
      ...sitting,
      ...Array.from({ length: 12 }, (_, i) => makeTrophy({ id: 10 + i, name: `Extra ${i}` })),
    ],
  })
  ai.mockResolvedValue({ text: '**Segundo**\nSessão boa. Próximo: Extra 0.' } as never)
  const text = await sittingRecap(user, many, sitting)
  const body = ai.mock.calls[0][1] as { kind: string; unlocked: unknown[]; focus?: unknown }
  expect(body.kind).toBe('recap')
  expect(body.unlocked).toEqual(sitting)
  expect(text).toBe(
    '🎮 **Sua sessão de Days Gone**: 2 troféus\n🏆 **Primeiro** (bronze, 50% de quem joga)\n🏆 **Segundo** (ouro, 12,5% de quem joga)\n\nSessão boa. Próximo: Extra 0.',
  )
  expect(logTip).toHaveBeenCalledWith('user:u1', 'recap', text, 'game:1')
})

test('a sitting with the platinum in it sends no mark and no next trophy: the platinum had its notice', async () => {
  const done = makeContext({
    trophies: [
      makeTrophy({ id: 1, name: 'Primeiro', earned: true }),
      makeTrophy({ id: 9, name: 'Platina', type: 'platinum', earned: true }),
    ],
  })
  await sittingRecap(user, done, done.trophies)
  const body = ai.mock.calls[0][1] as { mark?: unknown; focus?: unknown }
  expect(body.mark).toBeUndefined()
  expect(body.focus).toBeUndefined()
})

test('the collectibles go after Nexo’s words as written, never through the model', async () => {
  const unlocked = [makeTrophy({ earned: true })]
  const block = '📍 **Neste trecho do jogo**\n• **Flor 2/5, Camomila**\nNa árvore com vasos.'
  const text = await unlockReaction(user, ctx, unlocked, undefined, block)
  expect(ai).toHaveBeenCalledWith('/nexo/tip', { kind: 'unlock', context, unlocked })
  expect(text).toBe(`🏆 **${unlocked[0].name}**\n\nResposta\n\n${block}`)
  expect(await proactiveTip(user, ctx, undefined, undefined, block)).toBe(`Resposta\n\n${block}`)
})

test('with the next chapter’s checklist, a focus that is only its story trophy still goes, without a trick; the relief goes under the trophy', async () => {
  const chapters = makeContext({
    trophies: [
      makeTrophy({ id: 1, name: 'Capítulo 4', earned: true }),
      makeTrophy({ id: 2, name: 'Capítulo 5' }),
      // Far from any mark (first, halfway, final stretch), so no cheer of its own.
      makeTrophy({ id: 3, name: 'Primeiro', earned: true }),
      ...Array.from({ length: 12 }, (_, i) => makeTrophy({ id: 10 + i, name: `Extra ${i}` })),
    ],
    guide: {
      roadmap: [{ phase: 'História', goal: '', trophies: ['Capítulo 4', 'Capítulo 5'] }],
      milestones: [
        { after: null, tips: [] },
        { after: 'Capítulo 4', tips: [] },
        { after: 'Capítulo 5', tips: [] },
      ],
    } as unknown as GameContext['guide'],
  })
  const unlocked = [chapters.trophies[0]]
  const relief = '🔒 **Capítulo 4** era perdível.'
  const text = await unlockReaction(user, chapters, unlocked, undefined, 'checklist', relief)
  const sent = (ai.mock.calls[0][1] as { focus?: { trophy?: string; trick?: string } }).focus
  expect(sent?.trophy).toBe('Capítulo 5')
  expect(sent?.trick).toBeUndefined()
  expect(text).toBe(`🏆 **Capítulo 4**\n\n${relief}\n\nResposta\n\nchecklist`)
  ai.mockClear()
  await unlockReaction(user, chapters, unlocked)
  expect((ai.mock.calls[0][1] as { focus?: { trophy?: string } }).focus?.trophy).toBe('Capítulo 5')
})

test('an unlock reaction drops the trophy name Nexo repeats as a heading', () => {
  expect(withoutTitle('## Fogo Cruzado\n\nMandou bem.', ['Fogo Cruzado'])).toBe('Mandou bem.')
  expect(withoutTitle('**Fogo Cruzado**\nMandou bem.', ['Fogo Cruzado'])).toBe('Mandou bem.')
  expect(withoutTitle('Fogo Cruzado saiu cedo.', ['Fogo Cruzado'])).toBe('Fogo Cruzado saiu cedo.')
})

test('trophy help is stored in the chat so the player can follow up', async () => {
  const trophy = makeTrophy({ name: 'Mestre' })
  await trophyHelp(user, ctx, trophy)
  expect(ai).toHaveBeenCalledWith('/nexo/trophy-help', { context, trophy })
  expect(tags[0]).toEqual({ user: 'user:u1', action: 'chat' })
  expect(append.mock.calls).toEqual([
    ['user:u1', 'user', 'Dica para o troféu **Mestre**', 'game:1'],
    ['user:u1', 'assistant', 'Resposta', 'game:1'],
  ])
  expect(logTip).toHaveBeenCalledWith('user:u1', 'chat', 'Resposta', 'game:1')
})

test('a reply carries the conversation with notices in time order', async () => {
  await reply(user, 'e agora?', ctx)
  expect(ai).toHaveBeenCalledWith('/nexo/reply', {
    text: 'e agora?',
    context,
    // Each turn keeps its time, so a question asked again days later is not "the chat above".
    history: [
      { role: 'assistant', content: '(Aviso automático) Servidor', at: '2026-01-01T09:00:00Z' },
      { role: 'user', content: 'oi', at: '2026-01-01T10:00:00Z' },
      {
        role: 'assistant',
        content: '(Aviso automático sobre Days Gone) Troféu!',
        at: '2026-01-01T10:01:00Z',
      },
      { role: 'assistant', content: 'olá', at: '2026-01-01T10:02:00Z' },
    ],
    locale: 'pt-BR',
    // The game's one reason to come back today; the next answer goes without it.
    hook: 'falta 1 troféu pra 25% da platina: ofereça ajudar a fechar esse marco',
  })
  expect(append.mock.calls).toEqual([
    ['user:u1', 'user', 'e agora?', 'game:1'],
    ['user:u1', 'assistant', 'Resposta', 'game:1'],
  ])
  await reply(user, 'e depois?', ctx)
  expect((ai.mock.calls.at(-1)?.[1] as { hook?: string } | undefined)?.hook).toBeUndefined()
})

test('a question about what to go for now carries the journey, for Nexo to weigh the odds', async () => {
  const journey = { route: ['B'], times: [], reach: [{ trophy: 'B', from: 2, keepsGoing: false }] }
  const read = spyOn(facts, 'planFacts').mockResolvedValue(journey)
  await reply(user, 'Qual o próximo troféu mais fácil pra eu pegar agora e como?', ctx)
  expect(ai.mock.calls.at(-1)?.[1]).toMatchObject({ journey })
  // Any other question goes without it: the odds cost a call and some waiting.
  await reply(user, 'onde fica a chave do porão?', ctx)
  expect(read).toHaveBeenCalledTimes(1)
  expect(ai.mock.calls.at(-1)?.[1]).not.toHaveProperty('journey')
})

test('what counts as asking what to go for now', () => {
  for (const q of [
    'qual o mais fácil?',
    'Qual o mais tranquilo?',
    'qual o mais de boa',
    'Qual o próximo troféu?',
    'o que eu faço agora',
    'o que pego agora?',
    'por onde eu continuo?',
    "what's the easiest trophy left?",
    'what should I go for now?',
  ])
    expect(asksWhatNow(q)).toBe(true)
  for (const q of ['como pego o Strike?', 'onde ficam as revistas?', 'how do I beat the boss?'])
    expect(asksWhatNow(q)).toBe(false)
})

test('a conversation picks up the trophies the player brought up, after six hours', () => {
  const now = new Date('2026-01-03T10:00:00Z').getTime()
  const at = '2026-01-01T10:00:00Z'
  const said = (content: string, role = 'user') => ({ role, content, created_at: at })
  const trophies = [
    makeTrophy({ name: 'Maligna', earned: true, earnedAt: '2026-01-02T09:00:00Z' }),
    makeTrophy({ name: 'Discreta', earned: false }),
    makeTrophy({ name: 'Antiga', earned: true, earnedAt: '2025-12-01T09:00:00Z' }),
    makeTrophy({ name: 'Segredo', earned: false, hidden: true }),
  ]
  const asked = [said('e o maligna, a discreta, antiga e segredo?')]
  expect(resumeFrom(asked, trophies, now)).toEqual({
    hoursAgo: 48,
    earned: ['Maligna'],
    open: ['Discreta'],
  })
  // Only listed in an answer, or never named: nothing to pick up.
  expect(
    resumeFrom([said('o que falta?'), said('Discreta', 'assistant')], trophies, now),
  ).toBeNull()
  // A word that merely contains the name is not the trophy.
  expect(resumeFrom([said('indiscreta')], trophies, now)).toBeNull()
  // The conversation is still going on.
  expect(resumeFrom(asked, trophies, new Date(at).getTime() + 5 * 3_600_000)).toBeNull()
  expect(resumeFrom([], trophies, now)).toBeNull()
})

test('a reply sends the resume when there is one', async () => {
  spyOn(activity, 'recentMessages').mockResolvedValue([
    { id: 'm1', role: 'user', content: 'como faço Maligna?', created_at: '2026-01-01T10:00:00Z' },
  ])
  const trophies = [makeTrophy({ name: 'Maligna', earned: false })]
  await reply(user, 'oi', { ...ctx, trophies })
  expect(ai.mock.calls[0]?.[1]).toMatchObject({
    resume: { earned: [], open: ['Maligna'] },
  })
})

test('a reply without a game sends no context', async () => {
  await reply(user, 'oi')
  expect(ai.mock.calls[0][1]).toMatchObject({ text: 'oi', context: null })
  expect(logTip).toHaveBeenCalledWith('user:u1', 'chat', 'Resposta', undefined)
})

test('a message moderation refuses gets a notice, nothing stored', async () => {
  ai.mockRejectedValue(new aiModule.AiError(422, 'ai /nexo/reply: 422 moderated'))
  expect(await reply(user, 'algo ofensivo', ctx)).toContain('não posso responder')
  expect(append).not.toHaveBeenCalled()
  expect(logTip).not.toHaveBeenCalled()
})

test('any other failure of the service still fails the reply', async () => {
  ai.mockRejectedValue(new aiModule.AiError(500, 'down'))
  await expect(reply(user, 'oi', ctx)).rejects.toThrow('down')
})

test('a notice for a player reading English names the trophies and the next one in English', async () => {
  const en = makeUser({ locale: 'en' })
  const started = makeContext({
    trophies: [
      makeTrophy({ id: 1, name: 'Paus e Pedras', nameEn: 'Sticks and Stones', earned: true }),
      makeTrophy({
        id: 2,
        name: 'Pá, Pum',
        nameEn: 'Bang Bang',
        detail: 'Faça 50 tiros na cabeça',
        detailEn: 'Land 50 headshots',
      }),
      makeTrophy({ id: 3, name: 'Fim' }),
    ],
    guide: {
      roadmap: [
        { phase: 'Fase 1 — Começo', goal: '', trophies: ['Paus e Pedras', 'Pá, Pum'] },
        { phase: 'Fase 2 — Fim', goal: '', trophies: ['Fim'] },
      ],
    } as unknown as GameContext['guide'],
  })
  ai.mockResolvedValueOnce({ text: 'Easy platinum.' })
  const firsts = [started.trophies[0]]
  const text = await proactiveTip(en, started, undefined, undefined, undefined, firsts)
  const body = ai.mock.calls[0][1] as { focus?: { trophy?: string; detail?: string } }
  expect(body.focus).toMatchObject({ trophy: 'Bang Bang', detail: 'Land 50 headshots' })
  expect(text).toStartWith('🏆 **Sticks and Stones**\n\n')

  // An unlock that closes a phase: the model reads which, the title is in English.
  ai.mockResolvedValueOnce({ text: 'Nice.' })
  const done = makeContext({
    ...started,
    trophies: started.trophies.map((t) => (t.id === 2 ? { ...t, earned: true } : t)),
  })
  const unlocked = await unlockReaction(en, done, [done.trophies[1]])
  const sent = ai.mock.calls[1][1] as { focus?: { completed?: string } }
  expect(sent.focus?.completed).toBe('Fase 1')
  expect(unlocked).toStartWith('🏆 **Bang Bang**')
})
