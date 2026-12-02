import { camelKeys, one, plain, q, snakeKeys } from '../db.ts'
import { Language, type Locale } from '../i18n.ts'
import { gameRef } from './game.ts'

/** The guide every filter and summary reads, as a query expression on a `guide` row: the pt-BR one,
 * unless it was left behind by a change to the English one (then the English one); the other when
 * there is only one. */
export const GUIDE_READ =
  "(IF outdated = 'pt-BR' { guide_en ?? guide_pt } ELSE { guide_pt ?? guide_en })"

/** A game's guide in the reader's language: guide_en for English, guide_pt otherwise (and for
 * anything that matches trophies by name, which passes no language); the other one when that
 * language has none. Trophies match by their pt-BR or English name, so either guide works. */
export async function getGuide<T>(game: string, locale?: Locale): Promise<T | undefined> {
  const row = plain(
    await one<{ guide_pt?: T; guide_en?: T }>(
      'SELECT guide_pt, guide_en FROM guide WHERE game = $game LIMIT 1',
      { game: gameRef(game) },
    ),
  )
  const read =
    locale === Language.En ? (row?.guide_en ?? row?.guide_pt) : (row?.guide_pt ?? row?.guide_en)
  return read ? camelKeys(read) : undefined
}

/** The languages a game's guide is written in, pt-BR first; none without a guide. */
export async function guideLanguages(game: string): Promise<Locale[]> {
  const row = plain(
    await one<{ pt: boolean; en: boolean }>(
      'SELECT guide_pt != NONE AS pt, guide_en != NONE AS en FROM guide WHERE game = $game LIMIT 1',
      { game: gameRef(game) },
    ),
  )
  return [...(row?.pt ? [Language.PtBR] : []), ...(row?.en ? [Language.En] : [])]
}

/** Saves a guide in one language. The other one, when there is one, is left as it was and marked
 * outdated until it is translated again: no text is ever dropped. */
export async function saveGuide(game: string, guide: unknown, locale: Locale = Language.PtBR) {
  const [field, other] = locale === Language.En ? ['guide_en', 'pt-BR'] : ['guide_pt', 'en']
  const otherField = field === 'guide_en' ? 'guide_pt' : 'guide_en'
  await q(
    `UPSERT guide SET game = $game, ${field} = $guide, fetched_at = time::now(),
       outdated = IF ${otherField} != NONE { $other } ELSE { NONE } WHERE game = $game`,
    { game: gameRef(game), guide: snakeKeys(guide), other },
  )
}

/** Saves a researched guide in English with its pt-BR translation, both current. Without a
 * translation the English one is saved alone and a pt-BR one already there is marked outdated. */
export async function saveResearchedGuide(game: string, english: unknown, portuguese: unknown) {
  if (!portuguese) return saveGuide(game, english, Language.En)
  await q(
    `UPSERT guide SET game = $game, guide_en = $en, guide_pt = $pt, fetched_at = time::now(),
       outdated = NONE WHERE game = $game`,
    { game: gameRef(game), en: snakeKeys(english), pt: snakeKeys(portuguese) },
  )
}

export interface GuideSummary {
  game: string
  difficulty: number
  hours: number
  playthroughs: number
  hasMissables: boolean
  hasOnline: boolean
  unobtainable: string | null
  deep: boolean
}

// The quick facts of every stored guide, to list and sort games by them.
export async function guideSummaries(): Promise<GuideSummary[]> {
  return plain(
    await q<GuideSummary[]>(
      `SELECT game, g.difficulty AS difficulty, g.hours AS hours, g.playthroughs AS playthroughs,
         g.has_missables AS has_missables, g.has_online AS has_online,
         g.unobtainable AS unobtainable, passages > 0 AS deep
       FROM (SELECT game, passages, ${GUIDE_READ} AS g FROM guide) WHERE g != NONE`,
    ),
  ).map(camelKeys)
}
