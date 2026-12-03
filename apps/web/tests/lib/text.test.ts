import { describe, expect, test } from 'bun:test'
import { esc, guideText, md, nameText, plainText, uiText, userText } from '../../src/lib/text'

test('esc escapes HTML and accepts anything', () => {
  expect(esc('<b class="x">a & b</b>')).toBe('&lt;b class=&quot;x&quot;&gt;a &amp; b&lt;/b&gt;')
  expect(esc(null)).toBe('')
  expect(esc(42)).toBe('42')
})

test('plainText drops decorative emoji', () => {
  expect(plainText('🏆 Achados e perdidos 👍🏽')).toBe(' Achados e perdidos ')
  expect(plainText('1️⃣ passo')).toBe(' passo')
  expect(plainText(undefined)).toBe('')
})

test('nameText drops the bold markers from a title', () => {
  expect(nameText('Fase 2 — Depois do final e desafio **Meia-noite**')).toBe(
    'Fase 2 — Depois do final e desafio Meia-noite',
  )
  expect(nameText(null)).toBe('')
})

test('uiText drops emoji and escapes', () => {
  expect(uiText('🔥 <script>')).toBe(' &lt;script&gt;')
})

test('userText keeps **bold** and escapes the rest', () => {
  expect(userText('pegue **Isto é uma faca** <agora>')).toBe(
    'pegue <strong>Isto é uma faca</strong> &lt;agora&gt;',
  )
})

test('guideText bolds the game names and puts each step on its own line', () => {
  expect(
    guideText('Depois da missão **Lost Tower**, pegue o **arco**.\nFabrique <um> dardo.'),
  ).toBe(
    'Depois da missão <strong>Lost Tower</strong>, pegue o <strong>arco</strong>.<br>Fabrique &lt;um&gt; dardo.',
  )
})

describe('md', () => {
  test('paragraphs, with single line breaks kept', () => {
    expect(md('primeira\nlinha\n\nsegunda')).toBe('<p>primeira<br>linha</p><p>segunda</p>')
  })

  test('a heading line followed by its list', () => {
    expect(md('Como pegar:\n- mate o Quebrador\n2) use a faca')).toBe(
      '<p>Como pegar:</p><ul><li>mate o Quebrador</li><li>use a faca</li></ul>',
    )
  })

  test('text after a list starts a new paragraph', () => {
    expect(md('• um\n• dois\ndepois')).toBe('<ul><li>um</li><li>dois</li></ul><p>depois</p>')
  })

  test('bold, italics and code', () => {
    expect(md('**forte**, *leve* e `R2`')).toBe(
      '<p><strong>forte</strong>, <em>leve</em> e <code>R2</code></p>',
    )
  })

  test('quoted trophy names are highlighted', () => {
    expect(md('pegue “De raspão” logo')).toBe('<p>pegue <strong>“De raspão”</strong> logo</p>')
  })

  test('escapes what Nexo wrote before adding tags', () => {
    expect(md('<img src=x>')).toBe('<p>&lt;img src=x&gt;</p>')
  })
})

test('md links a cited source, https only, opening in a new tab', () => {
  expect(md('Fonte: [Canal Exemplo](https://www.youtube.com/watch?v=a&t=9s)')).toBe(
    '<p>Fonte: <a href="https://www.youtube.com/watch?v=a&amp;t=9s" target="_blank" rel="noopener noreferrer">Canal Exemplo</a></p>',
  )
  expect(md('[x](http://evil.example) [y](javascript:alert(1))')).toBe(
    '<p>[x](http://evil.example) [y](javascript:alert(1))</p>',
  )
})

test('a trophy name with asterisks of its own stays whole in bold', () => {
  expect(md('Pegou **T***, rabeta, droga e grana** agora')).toBe(
    '<p>Pegou <strong>T***, rabeta, droga e grana</strong> agora</p>',
  )
  expect(nameText('**T***, rabeta, droga e grana**')).toBe('T***, rabeta, droga e grana')
})

test('md links a game map page of the app, and no other path', () => {
  expect(md('[Abrir o mapa](/title/game/52189?view=map)')).toBe(
    '<p><a class="md-app-link" href="/title/game/52189?view=map"><svg class="icon" aria-hidden="true" focusable="false"><use href="#icon-map"/></svg>Abrir o mapa</a></p>',
  )
  expect(md('[x](/settings)')).toBe('<p>[x](/settings)</p>')
})
