/** Activity item from Nexo (trophy, session, tip): compact for the home screen, full for the history timeline. */
import { Link } from 'react-router'
import {
  defineMessages,
  Language,
  type MessageKey,
  type Translator,
  useMessages,
} from '../i18n/i18n'
import { fmtTime, fmtWhen } from '../lib/format'
import type { Tip } from '../lib/types'
import { Cover } from '../ui/cover'
import { Icon } from '../ui/icon'
import { Markdown } from '../ui/markdown'
import { Sk } from '../ui/skeleton'
import { AppLogo, assistantName } from './app-logo'
import { NoticeAsk } from './nexo-asks'
import { SharePlatinum } from './share-platinum'
import './tip.css'

/** Also read by the notifications panel, which shows the same items. */
export const messages = defineMessages({
  [Language.PtBR]: {
    kind: {
      start: 'início',
      unlock: 'troféu',
      platinum: 'platina',
      // The notice that closes a sitting, with every trophy of it.
      recap: 'resumo',
      session: 'sessão',
      route: 'rota',
      server: 'servidor',
      deal: 'promoção',
      answer: 'resposta',
      guide: 'guia',
      chat: 'chat',
      assistant: 'assistente',
    },
    library: 'Sua biblioteca',
    interests: 'Seus interesses',
    store: 'Ver na PS Store',
    deals: 'Ver as promoções',
  },
  [Language.En]: {
    kind: {
      start: 'start',
      unlock: 'trophy',
      platinum: 'platinum',
      recap: 'recap',
      session: 'session',
      route: 'route',
      server: 'server',
      deal: 'deal',
      answer: 'answer',
      guide: 'guide',
      chat: 'chat',
      assistant: 'assistant',
    },
    library: 'Your library',
    interests: 'Your interests',
    store: 'See on PS Store',
    deals: 'See the deals',
  },
})

const KINDS = [
  'start',
  'unlock',
  'platinum',
  'recap',
  'session',
  'route',
  'server',
  'deal',
  'answer',
  'guide',
  'chat',
  'assistant',
]

/** The tag of an activity item ("troféu", "sessão"); an unknown kind shows as it came. */
export const kindLabel = (t: Translator<typeof messages>, kind: string) =>
  KINDS.includes(kind) ? t(`kind.${kind}` as MessageKey<typeof messages>) : kind

export const KIND_ICON: Record<string, string> = {
  start: 'gamepad',
  unlock: 'trophy',
  platinum: 'crown',
  recap: 'trophy',
  session: 'clock',
  route: 'compass',
  server: 'globe',
  deal: 'tag',
  answer: 'nexo',
  guide: 'book-open',
  chat: 'nexo',
}

/** A game's page. The catalog id without its `game:` prefix: one clean address per game, the one
 * search engines and shared links know (the page reads both). */
export const titleHref = (gameId: string) =>
  `/title/game/${encodeURIComponent(gameId.replace(/^game:/, ''))}`

export { nexoHref } from './nexo-asks'

/** The item's mark: the assistant's logo for a tip it saved, else the kind's icon. */
function KindMark({ tip }: { tip: Tip }) {
  if (tip.kind === 'assistant') return <AppLogo name={tip.assistant ?? ''} />
  return <Icon name={KIND_ICON[tip.kind] ?? 'nexo'} />
}

export function TipItem({
  tip: tipItem,
  compact = false,
  ask = false,
}: {
  tip: Tip
  compact?: boolean
  /** Offers "tell me more" when it is a notice about playing a game (the latest of its game). */
  ask?: boolean
}) {
  const tr = useMessages(messages)
  const t = tipItem
  // A tip an assistant saved carries its name instead of the kind.
  const kind = (t.kind === 'assistant' && assistantName(t.assistant)) || kindLabel(tr, t.kind)
  // Without a game: a digest of deals is about the interests, anything else about the library.
  const about = tr(t.kind === 'deal' ? 'interests' : 'library')
  if (compact)
    return (
      <div className="tip">
        <b>
          <span className={`k kind-${t.kind}`}>
            <KindMark tip={t} /> {kind}
          </span>
          {t.game?.name || about}
        </b>
        <Markdown className="tip-content tip-preview" text={t.content} />
        <time>{fmtWhen(t.created_at)}</time>
      </div>
    )
  return (
    <article className={`entry kind-${t.kind}`}>
      <div className="entry-time">
        <time dateTime={t.created_at}>{fmtTime(t.created_at)}</time>
      </div>
      <div className="entry-marker">
        <span className="entry-icon">
          <KindMark tip={t} />
        </span>
      </div>
      <div className="entry-body">
        {t.game?.id ? (
          <Cover url={t.game.cover_url} name={t.game.name} className="entry-cover" />
        ) : (
          !!t.games?.length && (
            // A notice about several games: their covers as a mosaic in one cover's space.
            <span className="entry-covers" data-count={t.games.length}>
              {t.games.map((g) => (
                <Cover key={g.id} url={g.cover_url} name={g.name} className="entry-cover" />
              ))}
              {/* Past four games, the last cover says how many more the list names. */}
              {(t.games_count ?? 0) > t.games.length && (
                <span className="entry-covers-more">
                  +{(t.games_count ?? 0) - t.games.length + 1}
                </span>
              )}
            </span>
          )
        )}
        <div className="entry-main">
          <div className="entry-head">
            {t.game?.id ? (
              <Link className="tip-game" to={titleHref(t.game.id)}>
                {t.game.name}
              </Link>
            ) : (
              <span className="tip-game muted">{about}</span>
            )}
            <span className={`k kind-${t.kind}`}>{kind}</span>
          </div>
          <Markdown className="tip-content" text={t.content} />
          {t.kind === 'platinum' && t.game?.id && (
            <SharePlatinum gameId={t.game.id} name={t.game.name} labeled />
          )}
          {t.kind === 'deal' && <DealLink tip={t} />}
          {ask && t.game?.id && ABOUT_THE_GAME.includes(t.kind) && (
            <NoticeAsk game={t.game.id} name={t.game.name} />
          )}
        </div>
      </div>
    </article>
  )
}

/** Where a deal notice leads: the game's PS Store page; a digest of several games, the deals on the
 * goals page, where each one has its own link. */
function DealLink({ tip }: { tip: Tip }) {
  const t = useMessages(messages)
  const store = tip.game?.store_url
  if (store)
    return (
      <a className="text-link tip-action" href={store} target="_blank" rel="noopener noreferrer">
        {t('store')} <Icon name="arrow" />
      </a>
    )
  if (!tip.games?.length) return null
  return (
    <Link className="text-link tip-action" to="/games?tab=goals">
      {t('deals')} <Icon name="arrow" />
    </Link>
  )
}

// The notices about playing a game: a question about them goes to that game's conversation.
// A chat tip is already Nexo's answer to the player, so it gets none; a platinum is the end of the
// game, so it only asks to be shared.
const ABOUT_THE_GAME = ['start', 'unlock', 'recap', 'session', 'route', 'answer', 'guide']

/** Loading layout of a TipItem. */
export function TipSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className="tip">
      <b>
        <Sk w="44px" h={16} />
        <Sk w={compact ? '90px' : '110px'} h={10} />
      </b>
      <Sk w="100%" h={11} />
      <Sk w={compact ? '95%' : '92%'} h={11} style={{ marginTop: 8 }} />
      <Sk w={compact ? '70%' : '64%'} h={11} style={{ marginTop: 8 }} />
      {compact && <Sk w="90px" h={9} style={{ marginTop: 14 }} />}
    </div>
  )
}
