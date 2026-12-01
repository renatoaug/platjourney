import { useId, useMemo, useRef, useState } from 'react'
import { trophyWhen } from '../../../../shared/journey/places'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { campaignStep } from '../lib/campaign-text'
import {
  type CampaignTrack,
  campaignOrder,
  campaignPanels,
  campaignTrack,
  trophyKey,
} from '../lib/campaign-track'
import { number, pct } from '../lib/format'
import { trophyDetail, trophyName } from '../lib/trophy-text'
import type { CurrentGame, Trophy } from '../lib/types'
import { Icon } from '../ui/icon'
import { TrophyArt } from '../ui/trophy-art'
import { RoadmapChapters } from './trophy-roadmap'
import './journey-wide.css'
import { JourneyRoad } from './journey-road'
import './journey-campaign.css'

const messages = defineMessages({
  [Language.PtBR]: {
    opensAt: 'abre na',
    popsAround: 'sai por volta da',
    afterStory: 'depois da história',
    campaign: 'Campanha',
    title: 'Sua rota até a platina',
    lead: 'Montada a partir do seu progresso na PSN: uma rota só sua, com o próximo troféu sugerido pelo momento do jogo em que você está.',
    leadDone:
      'Platina conquistada: este é o caminho que você fez, cada troféu na ordem em que caiu.',
    leadPreview:
      'A ordem do guia até a platina. Com o jogo na sua biblioteca, a rota segue o seu progresso na PSN.',
    earned: 'Conquistado',
    story: 'História',
    world: 'Mundo aberto',
    now: 'Agora',
    nowTitle: 'O que sai a partir de onde você está',
    ongoing: 'Em andamento',
    counters: 'Contadores',
    noNow:
      'Nenhum objetivo com abertura confirmada neste ponto. Explore a campanha ou consulte o guia.',
    noCounters: 'A PSN ainda não informou contadores para os objetivos pendentes.',
    allDone: 'Platina conquistada. Explore os marcos da sua jornada.',
    count: '{value} / {target}',
    counterLabel: '{name}: {value} de {target}',
    more: 'Ver todos ({count})',
    less: 'Mostrar menos',
    outside: 'Ao longo da jornada · {count}',
    outsideLead: 'Objetivos contínuos ou sem um ponto exato no guia.',
    dlc: 'Conteúdo adicional · {count}',
  },
  [Language.En]: {
    opensAt: 'opens at',
    popsAround: 'pops around',
    afterStory: 'after the story',
    campaign: 'Campaign',
    title: 'Your route to platinum',
    lead: 'Built from your PSN progress: a route of your own, with the next trophy suggested for where you are in the game.',
    leadDone: 'Platinum earned: this is the way you went, each trophy in the order it fell.',
    leadPreview:
      'The guide’s order to the platinum. With the game in your library, the route follows your PSN progress.',
    earned: 'Earned',
    story: 'Story',
    world: 'Open world',
    now: 'Now',
    nowTitle: 'What opens from where you are',
    ongoing: 'In progress',
    counters: 'Counters',
    noNow: 'No objective with a confirmed opening here. Explore the campaign or check the guide.',
    noCounters: 'PSN has not reported counters for the pending objectives yet.',
    allDone: 'Platinum earned. Explore the milestones of your journey.',
    count: '{value} / {target}',
    counterLabel: '{name}: {value} of {target}',
    more: 'View all ({count})',
    less: 'Show less',
    outside: 'Along the way · {count}',
    outsideLead: 'Ongoing objectives or trophies without an exact point in the guide.',
    dlc: 'Additional content · {count}',
  },
})

function TrophyIdentity({ trophy }: { trophy: Trophy }) {
  return (
    <>
      <span className="campaign-art">
        <TrophyArt key={trophy.iconUrl} url={trophy.iconUrl} tier={trophy.type} />
      </span>
      <span className="campaign-row-copy">
        <b>{trophyName(trophy)}</b>
        <small>{trophyDetail(trophy)}</small>
      </span>
    </>
  )
}

function CampaignRows({
  trophies,
  counters,
  onPick,
  next,
  game,
}: {
  trophies: Trophy[]
  game?: CurrentGame
  counters?: boolean
  onPick: (trophies: Trophy[]) => void
  next?: Trophy
}) {
  const t = useMessages(messages)
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <div className={`campaign-rows${counters ? ' is-counters' : ''}`}>
        {(expanded ? trophies : trophies.slice(0, 5)).map((trophy) => (
          <button
            type="button"
            key={trophyKey(trophy)}
            className={`campaign-row${trophy === next ? ' is-next' : ''}`}
            onClick={() => onPick([trophy])}
          >
            <TrophyIdentity trophy={trophy} />
            {counters ? (
              <>
                <span className="campaign-counter-value">
                  {t('count', {
                    value: number(trophy.progressValue),
                    target: number(trophy.progressTarget),
                  })}
                </span>
                <span
                  className="campaign-counter-bar"
                  role="progressbar"
                  aria-label={t('counterLabel', {
                    name: trophyName(trophy),
                    value: number(trophy.progressValue),
                    target: number(trophy.progressTarget),
                  })}
                  aria-valuemin={0}
                  aria-valuemax={trophy.progressTarget ?? 1}
                  aria-valuenow={Math.min(trophy.progressValue ?? 0, trophy.progressTarget ?? 1)}
                >
                  <i
                    style={{
                      width: `${pct(((trophy.progressValue ?? 0) / (trophy.progressTarget ?? 1)) * 100)}%`,
                    }}
                  />
                </span>
              </>
            ) : (
              <RowEnd trophy={trophy} game={game} />
            )}
          </button>
        ))}
      </div>
      {trophies.length > 5 && (
        <button
          type="button"
          className="text-link campaign-more"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? t('less') : t('more', { count: trophies.length })}
          <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
        </button>
      )}
    </>
  )
}

/** The end of a trophy's row: the share of players who have it, or a mark when PSN gives none. */
/** The end of a trophy's row: where the story opens it, or for one that runs over a stretch, the
 * point it is expected to pop (the guide's prediction, or the player's pace). */
function RowEnd({ trophy, game }: { trophy: Trophy; game?: CurrentGame }) {
  const t = useMessages(messages)
  const when = game && trophyWhen(trophy, game.trophies, game.guide)
  if (!when) return <Icon name={trophy.earned ? 'check' : 'chevron-right'} />
  const ongoing = when.to !== undefined && when.to !== when.from
  const step = ongoing ? when.expected : when.from
  return (
    <span className="campaign-row-when">
      <small>{t(ongoing ? 'popsAround' : 'opensAt')}</small>
      <b>{step > when.total ? t('afterStory') : campaignStep(when.unit, number(step))}</b>
    </span>
  )
}

function PlacedCampaign({
  game,
  track,
  preview,
}: {
  game: CurrentGame
  /** The story's chapters and where trophies open, when the guide places them. */
  track?: CampaignTrack
  preview?: boolean
}) {
  const t = useMessages(messages)
  const id = useId()
  // The analysis runs once per game state, not on every pick.
  const { next, done } = useMemo(() => campaignOrder(game), [game])
  const { now, counters } = useMemo(() => campaignPanels(game), [game])
  const countsAnything = game.trophies.some((x) => x.progressTarget != null)
  const [selection, setSelection] = useState<Trophy[]>([])
  const road = useRef<HTMLDivElement>(null)
  const extra = game.trophies.filter((x) => x.groupId !== 'default')
  // What runs along the whole journey, without the counters: those have their own panel above.
  const outside = (track?.unplaced ?? []).filter(
    (x) => !counters.some((c) => trophyKey(c) === trophyKey(x)),
  )
  // A selected identity survives synchronization; its state and counters always use fresh data.
  const selected = selection.flatMap((x) =>
    game.trophies.filter((y) => trophyKey(x) === trophyKey(y)),
  )
  // A trophy chosen in the panels below takes the road to it and shows its advice there.
  const pick = (trophies: Trophy[]) => {
    setSelection(trophies.slice(0, 1))
    road.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <section className="journey-campaign" aria-labelledby={`${id}-title`} data-game={game.game.id}>
      <header className="campaign-heading">
        <div>
          <span className="campaign-eyebrow">{t('campaign')}</span>
          <h2 id={`${id}-title`}>{t('title')}</h2>
          <p>{t(preview ? 'leadPreview' : done ? 'leadDone' : 'lead')}</p>
        </div>
        <div className="campaign-legend">
          <span className="is-earned">
            <i />
            {t('earned')}
          </span>
          <span className="is-story">
            <i />
            {t('story')}
          </span>
          <span>
            <i />
            {t('world')}
          </span>
        </div>
      </header>
      <div ref={road}>
        <JourneyRoad
          game={game}
          track={track}
          preview={preview}
          selected={selected[0]}
          onSelect={(trophy) => setSelection([trophy])}
        />
      </div>
      <div className={`campaign-panels${countsAnything ? '' : ' is-single'}`}>
        <section className="campaign-panel" aria-labelledby={`${id}-now`}>
          <span className="campaign-eyebrow">{t('now')}</span>
          <h2 id={`${id}-now`}>{t('nowTitle')}</h2>
          {now.length ? (
            <CampaignRows trophies={now} next={next} onPick={pick} game={game} />
          ) : (
            <p className="campaign-empty">{t(done ? 'allDone' : 'noNow')}</p>
          )}
        </section>
        {/* A list PSN reports no counter for (any PS4 game) has no counters panel at all. */}
        {countsAnything && (
          <section className="campaign-panel" aria-labelledby={`${id}-counters`}>
            <span className="campaign-eyebrow">{t('ongoing')}</span>
            <h2 id={`${id}-counters`}>{t('counters')}</h2>
            {counters.length ? (
              <CampaignRows trophies={counters} counters onPick={pick} />
            ) : (
              <p className="campaign-empty">{t('noCounters')}</p>
            )}
          </section>
        )}
      </div>
      {outside.length > 0 && (
        <details className="campaign-outside">
          <summary>
            <Icon name="compass" />
            {t('outside', { count: outside.length })}
            <Icon name="chevron-down" />
          </summary>
          <p>{t('outsideLead')}</p>
          <CampaignRows trophies={outside} onPick={pick} />
        </details>
      )}
      <RoadmapChapters game={game} />
      {extra.length > 0 && (
        <details className="campaign-outside">
          <summary>
            <Icon name="plus" />
            {t('dlc', { count: extra.length })}
            <Icon name="chevron-down" />
          </summary>
          <CampaignRows trophies={extra} onPick={pick} />
        </details>
      )}
    </section>
  )
}

/** The journey: the road in the recommended order, with the story's chapters when the guide places
 * its trophies, and the panels under it. */
export function JourneyCampaign({
  game,
  preview,
}: {
  game: CurrentGame
  /** A game outside the library: the journey from its start, nothing of the player's. */
  preview?: boolean
}) {
  const track = useMemo(() => campaignTrack(game), [game])
  return <PlacedCampaign key={game.np} game={game} track={track} preview={preview} />
}
