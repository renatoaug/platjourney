/** Where a piece of advice came from: a bookmark icon and the source names, under a divider. */
import type { ReactNode } from 'react'
import { Icon } from './icon'
import './source-note.css'

// A cited source Nexo links to its page or to the video minute: "[Site](https://...)", https only.
const LINK = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g

function withLinks(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LINK)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    out.push(
      <a key={at} href={m[2]} target="_blank" rel="noopener noreferrer">
        {m[1]}
      </a>,
    )
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function SourceNote({ text }: { text: string }) {
  return (
    <div className="source-note">
      <Icon name="bookmark" />
      <span>{withLinks(text)}</span>
    </div>
  )
}

// The link to a page of the app that may close an answer after its source line (the game's map).
const APP_LINK_END = /\n\s*\[[^\]\n]+\]\(\/[^)\s]+\)\s*$/

/** Nexo ends answers with a "Fonte: ..." line, sometimes followed by a link to the game's map;
 * split the source off so it renders as a source note, and keep the link in the text. */
export function splitSource(content = ''): [string, string | null] {
  const link = content.match(APP_LINK_END)
  const [text, tail] =
    link?.index !== undefined ? [content.slice(0, link.index), link[0]] : [content, '']
  const m = text.match(/\n\s*((?:Fontes?|Sources?):[^\n]+)\s*$/)
  return m && m.index !== undefined ? [text.slice(0, m.index) + tail, m[1].trim()] : [content, null]
}
