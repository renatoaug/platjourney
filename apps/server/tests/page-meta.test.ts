import './env.ts'
import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import type { IncomingMessage } from 'node:http'
import { pageMeta, siteBase, withPageMeta } from '../src/page-meta.ts'
import * as games from '../src/repository/game.ts'
import * as guides from '../src/repository/guide.ts'
import * as users from '../src/repository/user.ts'
import { makeGame, makeUser } from './api-fixtures.ts'

const req = (language = 'pt-BR') =>
  ({ headers: { 'accept-language': language } }) as unknown as IncomingMessage

const SHELL = `<title>PlatJourney</title>
<meta name="description" content="general">
<meta property="og:title" content="PlatJourney">
<meta property="og:description" content="general">
<meta property="og:image" content="/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="app">
`

beforeEach(() => {
  spyOn(games, 'getGame').mockResolvedValue(
    makeGame({ id: 'game:7', name: 'Astro Bot', art_url: 'https://img/art.jpg' }),
  )
  spyOn(guides, 'getGuide').mockResolvedValue({
    difficulty: 3,
    hours: 25,
    playthroughs: 1,
    missables: [{ trophy: 'a', when: '', how: '' }],
  })
  spyOn(guides, 'guideLanguages').mockResolvedValue(['pt-BR', 'en'])
  spyOn(users, 'userByOnlineId').mockResolvedValue(makeUser({ psn_online_id: 'Kratos_BR' }))
})

afterEach(() => mock.restore())

test("a game's page is previewed with its guide's facts and its art", async () => {
  expect(await pageMeta(req(), '/title/game/7')).toMatchObject({
    title: 'Guia de platina de Astro Bot · PlatJourney',
    description: 'Dificuldade 3/10, cerca de 25h, 1 jogatina. 1 troféu perdível.',
    image: 'https://img/art.jpg',
    canonical: '/title/game/7',
    trail: [
      { name: 'Guias de platina', path: '/guides' },
      { name: 'Astro Bot', path: '/title/game/7' },
    ],
  })
  expect(games.getGame).toHaveBeenCalledWith('game:7')
  // The address the app's links once wrote, the id encoded, is the same page.
  expect((await pageMeta(req(), '/title/game/game%3A7'))?.canonical).toBe('/title/game/7')
  expect((await pageMeta(req('en'), '/title/game/game:7'))?.title).toBe(
    'Astro Bot platinum guide · PlatJourney',
  )
})

test('a game without a guide still names it, and an unknown one keeps the general preview', async () => {
  spyOn(guides, 'getGuide').mockResolvedValue(undefined)
  expect((await pageMeta(req(), '/title/game/7'))?.description).toBe(
    'Os troféus de Astro Bot e o caminho até a platina no PlatJourney.',
  )
  spyOn(games, 'getGame').mockResolvedValue(undefined)
  expect(await pageMeta(req(), '/title/game/7')).toBeNull()
})

test('a profile is previewed only for someone who shows up in the community', async () => {
  expect((await pageMeta(req(), '/profiles/kratos_br'))?.title).toBe('Kratos_BR · PlatJourney')
  // Shared links get the preview; search engines leave it out.
  expect((await pageMeta(req(), '/profiles/kratos_br'))?.noindex).toBe(true)
  spyOn(users, 'userByOnlineId').mockResolvedValue(makeUser({ community_visible: false }))
  expect(await pageMeta(req(), '/profiles/kratos_br')).toBeNull()
})

test('the guides have their own preview, and other addresses none', async () => {
  expect((await pageMeta(req(), '/guides'))?.title).toBe('Guias de platina · PlatJourney')
  expect(await pageMeta(req(), '/games')).toBeNull()
  expect(await pageMeta(req(), '/title/name/Astro')).toBeNull()
})

test("the shell takes the page's preview, escaped, and drops the app picture's size", () => {
  const html = withPageMeta(SHELL, {
    title: 'A <b> & "c"',
    description: 'd',
    image: 'https://img/x.jpg',
  })
  expect(html).toContain('<title>A &lt;b&gt; &amp; &quot;c&quot;</title>')
  expect(html).toContain('<meta property="og:image" content="https://img/x.jpg">')
  expect(html).toContain('<meta name="description" content="d">')
  expect(html).not.toContain('og:image:width')
  expect(withPageMeta(SHELL, null)).toBe(SHELL)
  // Without its own picture, the app's stays with its size.
  expect(withPageMeta(SHELL, { title: 't', description: 'd' })).toContain('og:image:width')
})

test('a public page names its one address for search engines when the app address is known', () => {
  const html = `${SHELL}</head>`
  const meta = { title: 't', description: 'd', canonical: '/title/game/7' }
  const out = withPageMeta(html, meta, 'https://app.example')
  expect(out).toContain('<link rel="canonical" href="https://app.example/title/game/7">')
  expect(out).toContain('<meta property="og:url" content="https://app.example/title/game/7">')
  expect(withPageMeta(html, meta)).not.toContain('canonical')
})

test('each language has its own address, and every version names the others', async () => {
  const byAddress = (url: string, language = 'pt-BR') =>
    ({ url, headers: { 'accept-language': language } }) as unknown as IncomingMessage
  // The address's language wins over the reader's.
  const en = await pageMeta(byAddress('/title/game/7?lang=en', 'pt-BR'), '/title/game/7')
  expect(en).toMatchObject({
    title: 'Astro Bot platinum guide · PlatJourney',
    lang: 'en',
    language: 'en',
  })
  // An unknown one is ignored: the page follows the reader.
  const plain = await pageMeta(byAddress('/title/game/7?lang=fr', 'pt-BR'), '/title/game/7')
  expect(plain?.lang).toBeUndefined()
  expect(plain?.language).toBe('pt-BR')

  const html = `<html lang="pt-BR">${SHELL}</head>`
  const out = withPageMeta(html, en, 'https://app.example')
  expect(out).toContain('<html lang="en">')
  expect(out).toContain('<link rel="canonical" href="https://app.example/title/game/7?lang=en">')
  expect(out).toContain(
    '<link rel="alternate" hreflang="pt-BR" href="https://app.example/title/game/7?lang=pt-BR">',
  )
  expect(out).toContain(
    '<link rel="alternate" hreflang="en" href="https://app.example/title/game/7?lang=en">',
  )
  expect(out).toContain(
    '<link rel="alternate" hreflang="x-default" href="https://app.example/title/game/7">',
  )
  // The plain address is its own canonical, the version that follows the reader.
  expect(withPageMeta(html, plain, 'https://app.example')).toContain(
    '<link rel="canonical" href="https://app.example/title/game/7">',
  )
})

test('a game whose guide is only in pt-BR announces no English version, and its English address points to the pt-BR one', async () => {
  spyOn(guides, 'guideLanguages').mockResolvedValue(['pt-BR'])
  const asked = { url: '/title/game/7?lang=en', headers: {} } as unknown as IncomingMessage
  const en = await pageMeta(asked, '/title/game/7')
  expect(en).toMatchObject({ lang: 'en', languages: ['pt-BR'] })
  const out = withPageMeta(`<html lang="pt-BR">${SHELL}</head>`, en, 'https://app.example')
  expect(out).toContain('<link rel="canonical" href="https://app.example/title/game/7?lang=pt-BR">')
  expect(out).toContain(
    '<link rel="alternate" hreflang="pt-BR" href="https://app.example/title/game/7?lang=pt-BR">',
  )
  expect(out).not.toContain('hreflang="en"')
  // A game without a guide is told in each language: both versions stay.
  spyOn(guides, 'guideLanguages').mockResolvedValue([])
  expect((await pageMeta(asked, '/title/game/7'))?.languages).toBeUndefined()
})

test('the sign-in page asks search engines to leave it out', async () => {
  const meta = await pageMeta(req(), '/entrar')
  expect(meta).toMatchObject({ title: 'Entrar · PlatJourney', noindex: true })
  const out = withPageMeta(`<html lang="pt-BR">${SHELL}</head>`, meta, 'https://app.example')
  expect(out).toContain('<meta name="robots" content="noindex">')
  expect(out).not.toContain('rel="canonical"')
  // Any other page stays indexable.
  const guides = withPageMeta(SHELL, await pageMeta(req(), '/guides'), 'https://app.example')
  expect(guides).not.toContain('noindex')
})

test('the app address comes from the request when none is set, and only from a plain host', () => {
  const r = (headers: Record<string, string>) => ({ headers }) as unknown as IncomingMessage
  expect(siteBase(r({ host: 'app.example', 'x-forwarded-proto': 'https' }))).toBe(
    'https://app.example',
  )
  expect(siteBase(r({ host: 'evil"<x>' }))).toBeNull()
})

test("a game's page carries its guide as text, escaped, in the guide's sections", async () => {
  spyOn(guides, 'getGuide').mockResolvedValue({
    difficulty: 3,
    hours: 25,
    playthroughs: 1,
    overview: 'A <short> **Astro** platinum.',
    missables: [{ trophy: 'Lost & Found', when: 'Chapter 2', how: '' }],
    roadmap: [{ phase: 'Story', goal: 'Beat the game.\n1. Then the rest', trophies: [] }],
    earlyTips: ['Turn on the hints.'],
    easiest: { trophy: 'Hello', why: 'The first level' },
    hardest: null,
    mostTedious: null,
  })
  const content = (await pageMeta(req(), '/title/game/7'))?.content ?? ''
  expect(content).toStartWith('<h1>Guia de platina de Astro Bot</h1>')
  expect(content).toContain('<p>A &lt;short&gt; <b>Astro</b> platinum.</p>')
  expect(content).toContain(
    '<h2>Troféus perdíveis</h2><ul><li><b>Lost &amp; Found</b>: Chapter 2</li></ul>',
  )
  expect(content).toContain(
    '<h2>Roteiro até a platina</h2><ol><li><b>Story</b>: Beat the game.<br>1. Then the rest</li></ol>',
  )
  expect(content).toContain('<li>Turn on the hints.</li>')
  expect(content).toContain('<li>Mais fácil: <b>Hello</b>: The first level</li>')
  expect(content).toContain('<a href="/guides">Guias de platina</a>')
  // A guide without a section has no empty heading for it.
  spyOn(guides, 'getGuide').mockResolvedValue(undefined)
  const bare = (await pageMeta(req(), '/title/game/7'))?.content ?? ''
  expect(bare).not.toContain('<h2>')
})

test("the shell holds the page's text for readers without the app, and its place as a trail", () => {
  const html = `${SHELL}</head><div id="root">\n<div class="boot-screen"></div>`
  const meta = {
    title: 't',
    description: 'd',
    content: '<h1>Astro</h1>',
    trail: [
      { name: 'Guias', path: '/guides' },
      { name: 'A </script>', path: '/title/game/7' },
    ],
  }
  const out = withPageMeta(html, meta, 'https://app.example')
  expect(out).toContain(
    '<div id="root">\n<article class="page-preview" hidden><h1>Astro</h1></article>',
  )
  const block = out.match(/<script type="application\/ld\+json">(.*)<\/script>/)?.[1] ?? ''
  expect(block).not.toContain('</script>')
  expect(JSON.parse(block)).toEqual({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Guias', item: 'https://app.example/guides' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'A </script>',
        item: 'https://app.example/title/game/7',
      },
    ],
  })
  // Without the app's address there is no trail; the text stays.
  expect(withPageMeta(html, meta)).not.toContain('BreadcrumbList')
})
