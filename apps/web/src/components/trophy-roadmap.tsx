import {
  type CSSProperties,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { trophyNeeds } from '../../../../shared/journey/graph'
import { achievementHistory, earnedTimestamp } from '../../../../shared/journey/history'
import { trophyMatches } from '../../../../shared/journey/ongoing'
import { type StoryUnit, trophyWhen, usualStep } from '../../../../shared/journey/places'
import { defineMessages, getLocale, Language, useMessages } from '../i18n/i18n'
import { type RoadStopGeometry, roadPoint, roadSegment, roadStop } from '../lib/roadmap-motion'
import {
  ongoingObjectives,
  personalRoadmap,
  phasePlan,
  stretchTips,
  trophyAdvice,
  trophyKind,
  trophyMentions,
  trophyRoadmap,
} from '../lib/trophy-roadmap'
import { trophyDetail, trophyName } from '../lib/trophy-text'
import type { CurrentGame, RouteTip, Trophy, TrophyKind } from '../lib/types'
import { useSwipe, useSwipeHint } from '../lib/use-swipe'
import { Icon } from '../ui/icon'
import { GuideText } from '../ui/markdown'
import { Sk } from '../ui/skeleton'
import { TrophyArt } from '../ui/trophy-art'
import { image } from './game-showcase'
import { JourneyLink } from './journey-link'
import { TrophyAsks } from './nexo-asks'
import { nexoHref } from './tip'
import { TrophyComments } from './trophy-comments'
import './trophy-roadmap.css'
import { TrophyMedal } from '../ui/trophy-medal'

type RoadmapGame = Pick<CurrentGame, 'game' | 'name' | 'np' | 'trophies' | 'guide' | 'focus'>

const messages = defineMessages({
  [Language.PtBR]: {
    campaign: 'Caminho até a platina',
    origin: 'Início da rota',
    confirmedCount: '{count} conquistados',
    destination: 'Destino',
    mapNote: 'Rota sugerida, não sua localização no jogo.',
    historyMapNote: 'Conquistas confirmadas · próximos objetivos recalculados.',
    undated: 'Data indisponível',
    phasePlan: 'Plano da fase',
    tipsCount: { one: 'Ver {count} ponto do roteiro', other: 'Ver os {count} pontos do roteiro' },
    chapters: 'Por capítulo',
    chapterStart: 'Começo do jogo',
    chapterAfter: 'Depois de {trophy}',
    forTrophy: 'Para o troféu {trophy}',
    where: 'Onde estão',
    stretch: 'Pra aproveitar depois deste troféu',
    titledCount: '{title} ({count})',
    track: 'Trilha da rota',
    baseTrack: 'Base',
    dlcTrack: 'DLC {count}',
    routeComplete: 'Rota completa',
    routeEarned: 'Conquistado',
    readAdvice: 'Ler dica deste objetivo',
    title: 'Sua jornada da platina',
    ongoing: 'Ao longo da jornada',
    ongoingNote:
      'Cuide destes objetivos enquanto avança. A seleção da trilha não indica sua posição real no jogo.',
    repeated: 'Citado em vários pontos do roteiro',
    counter: 'Objetivo com contador da PSN',
    duration: 'Acompanhamento durante a campanha',
    long: 'Contagem longa, segundo o guia',
    early: 'Orientação para o início',
    counterProgress: 'PSN: {value} / {target}',
    catalogCount: '{total} troféus',
    ahead: 'Caminho à frente',
    past: 'Conquistas anteriores ({count})',
    stageDone: 'Caminho concluído',
    previous: 'Marco anterior',
    next: 'Próximo marco',
    resume: 'Voltar à sugestão',
    selected: 'Desafio em foco',
    guidance: 'Objetivo',
    map: 'MAPA DA JORNADA',
    lead: 'Montada a partir do seu progresso na PSN: uma rota só sua, com o próximo troféu sugerido pelo momento do jogo em que você está.',
    leadPreview:
      'A ordem do guia até a platina. Com o jogo na sua biblioteca, a rota segue o seu progresso na PSN.',
    route: {
      label: 'A rota até a platina',
      dlc: 'Conteúdo adicional',
      next: 'Próximo',
      earnedFold: { one: '{count} conquistado', other: '{count} conquistados' },
      tier: { platinum: 'Platina', gold: 'Ouro', silver: 'Prata', bronze: 'Bronze' },
      legend: 'O que cada tipo quer dizer',
      swipeHint: 'Arraste para os lados para ir ao próximo troféu, aqui e na estrada.',
      kindHint: {
        natural: 'vem jogando a história',
        hunt: 'precisa ir atrás: um item, um lugar, uma condição',
        grind: 'repetir até o contador fechar',
      },
    },
    missable: 'Perdível',
    finale: 'Platina',
    kind: { natural: 'Natural', hunt: 'Caçada', grind: 'Grind' },
    kindCount: {
      platinum: { one: '{count} platina', other: '{count} platinas' },
      natural: { one: '{count} natural', other: '{count} naturais' },
      hunt: { one: '{count} caçada', other: '{count} caçadas' },
      grind: { one: '{count} grind', other: '{count} grinds' },
    },
    count: '{earned} de {total} conquistados',
    platinum: 'A conquista final',
    dlc: 'Além do jogo base',
    earned: 'Conquistado',
    suggestion: 'Sugestão para agora',
    note: 'Como fazer',
    helpful: 'Essa dica ajudou?',
    helpfulYes: 'Sim',
    helpfulNo: 'Não',
    helpfulThanks: 'Valeu! Isso ajuda a melhorar as dicas.',
    whyTitle: 'Valeu! O que faltou?',
    why: {
      detail: 'Faltou detalhe',
      wrong: 'Está errada',
      unclear: 'Não entendi',
      own: 'Outro',
    },
    whyNote: 'Conte o que faltou',
    whySend: 'Enviar',
    talk: 'Conversar com Nexo',
    ask: 'Perguntar ao Nexo',
    natural: 'Esse troféu cai naturalmente durante a história.',
    warning: 'Atenção antes de avançar',
    online: 'Objetivo online',
    bug: 'Problema relatado no guia',
    secret: 'Troféu oculto',
    secretNote: 'Nome, descrição e dicas protegidos para evitar spoilers.',
    progress: 'Progresso do troféu na PSN: {value} / {target}',
    progressTitle: 'Progresso na PSN',
    whenStory: 'Você ganha seguindo a história.',
    whenUsuallyGet: 'Quem já fez costuma conseguir {place} ({count} jogadores).',
    placeStart: 'no início do jogo',
    placeAfter: 'depois da história',
    whenAt: 'Acontece {place}.',
    whenAtNatural: 'Você ganha seguindo a história, {place}.',
    whenRange: 'Dá para fazer {span}.',
    whenAfter: 'Dá para começar {place} e terminar depois da história.',
    whenStart: 'Dá para começar {place}.',
    whenUsually: 'Quem já fez costuma fechar {place} ({count} jogadores).',
    whenBehind: 'Acontecia {place}, que ficou para trás. Dá para voltar pela seleção de {units}.',
    whenBehindNoReplay: 'Acontecia {place}, que ficou para trás.',
    whenPace: 'No seu ritmo, fecha {place}.',
    whenLate: 'No seu ritmo atual, só fecha depois da história.',
    needs: 'Antes, passe por {steps}.',
    needsUntil: 'Só dá até {step}.',
    needsLost: 'Não sai mais neste save: {step} já passou.',
    place: {
      mission: 'na missão {n}',
      chapter: 'no capítulo {n}',
      episode: 'no episódio {n}',
      act: 'no ato {n}',
      level: 'na fase {n}',
    },
    span: {
      mission: 'da missão {from} à {to}',
      chapter: 'do capítulo {from} ao {to}',
      episode: 'do episódio {from} ao {to}',
      act: 'do ato {from} ao {to}',
      level: 'da fase {from} à {to}',
    },
    unit: {
      mission: { one: 'missão', other: 'missões' },
      chapter: { one: 'capítulo', other: 'capítulos' },
      episode: { one: 'episódio', other: 'episódios' },
      act: { one: 'ato', other: 'atos' },
      level: { one: 'fase', other: 'fases' },
    },
    empty:
      'Os troféus ainda não estão disponíveis. O roteiro aparece quando a sincronização os trouxer.',
    bronze: 'Bronze',
    silver: 'Prata',
    gold: 'Ouro',
    platinumType: 'Platina',
  },
  [Language.En]: {
    campaign: 'Path to platinum',
    origin: 'Route beginning',
    confirmedCount: '{count} earned',
    destination: 'Destination',
    mapNote: 'Suggested route, not your location in the game.',
    historyMapNote: 'Confirmed achievements · next objectives recalculated.',
    undated: 'Date unavailable',
    phasePlan: 'Phase plan',
    tipsCount: { one: 'See {count} route point', other: 'See all {count} route points' },
    chapters: 'By chapter',
    chapterStart: 'Start of the game',
    chapterAfter: 'After {trophy}',
    forTrophy: 'For the {trophy} trophy',
    where: 'Where they are',
    stretch: 'To do after this trophy',
    titledCount: '{title} ({count})',
    track: 'Route track',
    baseTrack: 'Base',
    dlcTrack: 'DLC {count}',
    routeComplete: 'Full route',
    routeEarned: 'Earned',
    readAdvice: 'Read this objective’s advice',
    title: 'Your platinum journey',
    ongoing: 'Throughout the journey',
    ongoingNote:
      'Keep these objectives in mind as you play. Selecting a milestone does not indicate your actual location in the game.',
    repeated: 'Mentioned at several points in the roadmap',
    counter: 'Objective with a PSN counter',
    duration: 'Follow throughout the campaign',
    long: 'A long count, per the guide',
    early: 'Guidance for the start',
    counterProgress: 'PSN: {value} / {target}',
    catalogCount: '{total} trophies',
    ahead: 'The road ahead',
    past: 'Previous achievements ({count})',
    stageDone: 'Path complete',
    previous: 'Previous milestone',
    next: 'Next milestone',
    resume: 'Return to suggestion',
    selected: 'Challenge in focus',
    guidance: 'Objective',
    map: 'JOURNEY MAP',
    lead: 'Built from your PSN progress: a route of your own, with the next trophy suggested for where you are in the game.',
    leadPreview:
      'The guide’s order to the platinum. With the game in your library, the route follows your PSN progress.',
    route: {
      label: 'The route to the platinum',
      dlc: 'Additional content',
      next: 'Next',
      earnedFold: { one: '{count} earned', other: '{count} earned' },
      tier: { platinum: 'Platinum', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' },
      legend: 'What each kind means',
      swipeHint: 'Swipe sideways to go to the next trophy, here and on the road.',
      kindHint: {
        natural: 'comes as you play the story',
        hunt: 'you go after it: an item, a place, a condition',
        grind: 'repeat until the counter is full',
      },
    },
    missable: 'Missable',
    finale: 'Platinum',
    kind: { natural: 'Natural', hunt: 'Hunt', grind: 'Grind' },
    kindCount: {
      platinum: { one: '{count} platinum', other: '{count} platinums' },
      natural: { one: '{count} natural', other: '{count} natural' },
      hunt: { one: '{count} hunt', other: '{count} hunts' },
      grind: { one: '{count} grind', other: '{count} grinds' },
    },
    count: '{earned} of {total} earned',
    platinum: 'The final achievement',
    dlc: 'Beyond the base game',
    earned: 'Earned',
    suggestion: 'Suggested for now',
    note: 'How to do it',
    helpful: 'Did this tip help?',
    helpfulYes: 'Yes',
    helpfulNo: 'No',
    helpfulThanks: 'Thanks! This helps us improve the tips.',
    whyTitle: 'Thanks! What was missing?',
    why: {
      detail: 'Not enough detail',
      wrong: 'It is wrong',
      unclear: 'Hard to follow',
      own: 'Other',
    },
    whyNote: 'Tell us what was missing',
    whySend: 'Send',
    talk: 'Talk to Nexo',
    ask: 'Ask Nexo',
    natural: 'This trophy comes naturally as you play the story.',
    warning: 'Before moving on',
    online: 'Online objective',
    bug: 'Issue reported in the guide',
    secret: 'Hidden trophy',
    secretNote: 'Name, description and advice are protected to avoid spoilers.',
    progress: 'Trophy progress on PSN: {value} / {target}',
    progressTitle: 'Progress on PSN',
    whenStory: 'You earn it by following the story.',
    whenUsuallyGet: 'Players who did it usually get it {place} ({count} players).',
    placeStart: 'at the start of the game',
    placeAfter: 'after the story',
    whenAt: 'Happens {place}.',
    whenAtNatural: 'You earn it by following the story, {place}.',
    whenRange: 'You can work on it {span}.',
    whenAfter: 'You can start it {place} and finish it after the story.',
    whenStart: 'You can start it {place}.',
    whenUsually: 'Players who did it usually close it {place} ({count} players).',
    whenBehind:
      'Happened {place}, which is behind you. You can go back by picking {units} in the menu.',
    whenBehindNoReplay: 'Happened {place}, which is behind you.',
    whenPace: 'At your pace, it closes {place}.',
    whenLate: 'At your current pace, it only closes after the story.',
    needs: 'First, go through {steps}.',
    needsUntil: 'Only until {step}.',
    needsLost: 'Not in this save anymore: {step} has passed.',
    place: {
      mission: 'in mission {n}',
      chapter: 'in chapter {n}',
      episode: 'in episode {n}',
      act: 'in act {n}',
      level: 'in level {n}',
    },
    span: {
      mission: 'from mission {from} to {to}',
      chapter: 'from chapter {from} to {to}',
      episode: 'from episode {from} to {to}',
      act: 'from act {from} to {to}',
      level: 'from level {from} to {to}',
    },
    unit: {
      mission: { one: 'mission', other: 'missions' },
      chapter: { one: 'chapter', other: 'chapters' },
      episode: { one: 'episode', other: 'episodes' },
      act: { one: 'act', other: 'acts' },
      level: { one: 'level', other: 'levels' },
    },
    empty: 'Trophies are not available yet. The roadmap appears once they have been synced.',
    bronze: 'Bronze',
    silver: 'Silver',
    gold: 'Gold',
    platinumType: 'Platinum',
  },
})

const anchor = (trophy: Trophy) => `roadmap-${encodeURIComponent(trophy.groupId)}-${trophy.id}`

/** The trophy's PSN counter as a bar, with the count beside its label. */
function PsnProgress({ value, target }: { value: number; target: number }) {
  const t = useMessages(messages)
  const done = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0
  const label = t('progress', { value, target })
  return (
    <div className="roadmap-progress roadmap-counter">
      <span className="barlabel">
        <span>{t('progressTitle')}</span>
        <b>
          {value} / {target}
        </b>
      </span>
      <span
        className="bar small"
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <i style={{ width: `${done}%` }} />
      </span>
    </div>
  )
}

/** What the panel shows for a trophy, from the guide. */
function adviceParts(trophy: Trophy, game: RoadmapGame) {
  const advice = trophyAdvice(trophy, game.guide)
  // A trophy's own trick already says how: the guide's other mentions of it only repeat it. Without
  // one, a tip beside the warning says the same thing, and steps that repeat a tip add nothing.
  const trick = advice.trick
  const tips = trick
    ? []
    : advice.tips.filter((tip) => !(tip.kind === 'missable' && advice.warning))
  const said = tips.map((tip) => tip.text).join(' ')
  return {
    advice,
    trick,
    tips,
    // A collection's trick says what to gather; where each piece is stays below it.
    locations: trick ? advice.tips.filter((tip) => tip.kind === 'collectible') : [],
    stretch: stretchTips(trophy, game.trophies, game.guide),
    steps: trick
      ? []
      : trophyMentions(trophy, game.trophies, game.guide).filter((s) => !said.includes(s)),
    // Once earned there is nothing left to lose.
    warning: trophy.earned ? undefined : advice.warning,
    natural: trophyKind(trophy, game.guide) === 'natural',
  }
}

function TrophyAdvice({ trophy, game }: { trophy: Trophy; game: RoadmapGame }) {
  const t = useMessages(messages)
  const { advice, trick, tips, locations, stretch, steps, warning, natural } = adviceParts(
    trophy,
    game,
  )
  const hasAdvice =
    trick ||
    warning ||
    advice.online ||
    advice.bug ||
    !!tips.length ||
    !!steps.length ||
    !!stretch.length
  // A story trophy with nothing to watch for has nothing to ask: it comes by playing. A hunt the
  // guide has no trick for gets the ready questions instead, in place of the advice.
  const bare = !hasAdvice && !natural
  return (
    <div className="roadmap-advice">
      {hasAdvice && (
        <div className="roadmap-advice-head">
          <span className="roadmap-advice-label">
            <Icon name="nexo" />
            {t('note')}
          </span>
          <AdviceAsk trophy={trophy} game={game} />
        </div>
      )}
      <NoAdvice show={bare} trophy={trophy} game={game} />

      {/* On a wide screen the lists of places sit beside the steps instead of under them. */}
      <div className="roadmap-advice-body">
        <div className="roadmap-advice-main">
          {trick && <TrickSteps text={trick} />}
          <ComesNaturally show={natural && !trick && !tips.length && !steps.length} />
          <RoadmapTips tips={tips} trophy={trophy} trophies={game.trophies} />
          {steps.map((step) => (
            <p key={step}>
              <GuideText text={step} />
            </p>
          ))}
          {warning && (
            <div className="roadmap-caution">
              <b>
                <Icon name="warning" />
                {t('warning')}
              </b>
              <p>
                <GuideText text={warning.when} />
              </p>
              {!trick && (
                <p>
                  <GuideText text={warning.how} />
                </p>
              )}
            </div>
          )}
          {/* The tip already says how, online part included; the note stands alone only without one. */}
          {advice.online && !trick && (
            <p>
              <b>{t('online')}: </b>
              <GuideText text={advice.online.what} />
            </p>
          )}
          {advice.bug && (
            <p>
              <b>{t('bug')}: </b>
              <GuideText
                text={[advice.bug.issue, advice.bug.workaround].filter(Boolean).join('\n')}
              />
            </p>
          )}
        </div>
        {(!!locations.length || !!stretch.length) && (
          <div className="roadmap-advice-aside">
            <StretchIndex tips={locations} game={game} title={t('where')} />
            <RoadmapTips
              tips={stretch}
              title={t('stretch')}
              trophy={trophy}
              trophies={game.trophies}
            />
          </div>
        )}
      </div>
      {hasAdvice && <TipRating trophy={trophy} />}
    </div>
  )
}

/** A trophy the guide has no trick for: one tap sends Nexo the question, instead of a lone link. */
function NoAdvice({ show, trophy, game }: { show: boolean; trophy: Trophy; game: RoadmapGame }) {
  if (!show || !game.np) return null
  return (
    <TrophyAsks
      np={game.np}
      name={game.name}
      trophy={trophyName(trophy)}
      className="roadmap-ask-chip"
    />
  )
}

/** A story trophy without steps of its own says so, instead of an empty "How to do it". */
function ComesNaturally({ show }: { show: boolean }) {
  const t = useMessages(messages)
  return show ? <p className="roadmap-advice-natural">{t('natural')}</p> : null
}

/** Asks the Nexo about this trophy, beside "How to do it". */
function AdviceAsk({ trophy, game }: { trophy: Trophy; game: RoadmapGame }) {
  const t = useMessages(messages)
  return (
    <JourneyLink className="roadmap-ask" to={nexoHref(game.np, game.name, trophyName(trophy))}>
      {t('ask')}
      <Icon name="arrow-right" />
    </JourneyLink>
  )
}

/**
 * A trick that opens with a one-line intro (what the trophy asks for) and an empty line shows the
 * intro apart; after it, a block of several lines reads as numbered steps and a one-line block as a
 * paragraph. One written one step per line, with no intro, reads as a numbered list; a single line
 * stays a paragraph.
 */
function TrickSteps({ text }: { text: string }) {
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
  if (blocks.length > 1 && !blocks[0].includes('\n')) {
    const [intro, ...rest] = blocks
    return (
      <>
        <p className="roadmap-trick-intro">
          <GuideText text={intro} />
        </p>
        {rest.map((block) => (
          <TrickBlock key={block} text={block} />
        ))}
      </>
    )
  }
  return <TrickBlock text={text} />
}

/** Lines in sequence read as numbered steps; a single line is a paragraph. */
function TrickBlock({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 2)
    return (
      <p>
        <GuideText text={text} />
      </p>
    )
  return (
    <ol className="roadmap-steps">
      {lines.map((line) => (
        <li key={line}>
          <GuideText text={line} />
        </li>
      ))}
    </ol>
  )
}

// "other" is also a plural category, so its text sits under another key.
const REASONS = ['detail', 'wrong', 'unclear', 'other'] as const
/** Room for the note inside a usage event, after its name and the trophy. */
const NOTE_LIMIT = 80

/**
 * Whether the tip helped. Nothing here talks to the server: the usage plugin reads each click from
 * `data-rate`, `data-reason` and the note form, with the trophy in `data-trophy` and the game in the
 * roadmap's `data-game`. A dislike counts on its own; the reason after it is optional.
 */
function TipRating({ trophy }: { trophy: Trophy }) {
  const t = useMessages(messages)
  const [step, setStep] = useState<'ask' | 'why' | 'note' | 'done'>('ask')
  const [note, setNote] = useState('')
  const label = `roadmap-rate-${trophy.id}`
  return (
    <div className="roadmap-rate" data-trophy={`${trophy.groupId}:${trophy.id}`}>
      {step === 'done' && <p role="status">{t('helpfulThanks')}</p>}
      {step === 'ask' && (
        <>
          <span id={label}>{t('helpful')}</span>
          <fieldset aria-labelledby={label}>
            {(['yes', 'no'] as const).map((answer) => (
              <button
                key={answer}
                type="button"
                className="chip"
                data-rate={answer}
                aria-label={t(answer === 'yes' ? 'helpfulYes' : 'helpfulNo')}
                title={t(answer === 'yes' ? 'helpfulYes' : 'helpfulNo')}
                onClick={() => setStep(answer === 'yes' ? 'done' : 'why')}
              >
                <Icon name={answer === 'yes' ? 'thumbs-up' : 'thumbs-down'} />
              </button>
            ))}
          </fieldset>
        </>
      )}
      {step === 'why' && (
        <>
          <span id={label} role="status">
            {t('whyTitle')}
          </span>
          <fieldset aria-labelledby={label} className="roadmap-rate-why">
            {REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                className="chip"
                data-reason={reason}
                onClick={() => setStep(reason === 'other' ? 'note' : 'done')}
              >
                {t(`why.${reason === 'other' ? 'own' : reason}`)}
              </button>
            ))}
          </fieldset>
        </>
      )}
      {step === 'note' && (
        <form
          className="roadmap-rate-note"
          onSubmit={(e) => {
            e.preventDefault()
            if (note.trim()) setStep('done')
          }}
        >
          <input
            type="text"
            aria-label={t('whyNote')}
            placeholder={t('whyNote')}
            maxLength={NOTE_LIMIT}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            // biome-ignore lint/a11y/noAutofocus: the field opens because the player asked to type
            autoFocus
          />
          <button type="submit" className="chip" disabled={!note.trim()}>
            {t('whySend')}
          </button>
        </form>
      )}
    </div>
  )
}

/** The guide's words for this trophy along the route. A long checklist stays folded. */
/** "Para o troféu <name> (<what it asks>)", the name in the accent color and what it asks in grey.
 * A secret trophy not earned yet keeps what it asks to itself. */
function TipTrophy({ name, label, trophy }: { name: string; label: string; trophy?: Trophy }) {
  const [before, after = ''] = label.split('{trophy}')
  const detail = trophy && !(trophy.hidden && !trophy.earned) ? trophyDetail(trophy) : ''
  return (
    <strong className="roadmap-tip-trophy">
      {before}
      <span>{name}</span>
      {after}
      {detail && <small> ({detail.replace(/\.$/, '')})</small>}
    </strong>
  )
}

/** The guide's tips as a list: each one's name, where, steps and what to do if passed. */
function RoadmapTipsList({
  tips,
  trophy,
  trophies = [],
}: {
  tips: RouteTip[]
  trophy?: Trophy
  /** The game's trophies, to say what the trophy a tip is for asks. */
  trophies?: Trophy[]
}) {
  const t = useMessages(messages)
  // A tip without a name of its own says which trophy it is for, unless it sits under that trophy.
  const forOther = (tip: RouteTip) =>
    tip.trophy && tip.trophy !== trophy?.name && tip.trophy !== trophy?.nameEn ? tip.trophy : null
  return (
    <ul className="roadmap-tips">
      {tips.map((tip) => (
        <li key={tipKey(tip)} data-piece={tipKey(tip)}>
          {tip.name ? (
            <strong>{tip.name}</strong>
          ) : (
            forOther(tip) && (
              <TipTrophy
                name={forOther(tip) ?? ''}
                label={t('forTrophy', { trophy: '{trophy}' })}
                trophy={trophies.find((x) => x.name === tip.trophy || x.nameEn === tip.trophy)}
              />
            )
          )}
          {tip.where && (
            <em>
              <GuideText text={tip.where} />
            </em>
          )}
          {tip.steps?.length ? (
            <ol>
              {tip.steps.map((step) => (
                <li key={step}>
                  <GuideText text={step} />
                </li>
              ))}
            </ol>
          ) : (
            <GuideText text={tip.text} />
          )}
          {tip.ifMissed && (
            <small>
              <GuideText text={tip.ifMissed} />
            </small>
          )}
        </li>
      ))}
    </ul>
  )
}

function RoadmapTips({
  tips,
  title,
  trophy,
  trophies,
}: {
  tips: RouteTip[]
  title?: string
  trophy?: Trophy
  trophies?: Trophy[]
}) {
  const t = useMessages(messages)
  if (!tips.length) return null
  const list = <RoadmapTipsList tips={tips} trophy={trophy} trophies={trophies} />
  if (tips.length < 3)
    return title ? (
      <section className="roadmap-tips-group">
        <b className="roadmap-tips-title">{title}</b>
        {list}
      </section>
    ) : (
      list
    )
  return (
    <details className="roadmap-advice-details">
      <summary>
        {title
          ? t('titledCount', { title, count: tips.length })
          : t('tipsCount', { count: tips.length })}
      </summary>
      {list}
    </details>
  )
}

const chapterId = (i: number) => `roadmap-chapter-${i}`

const tipKey = (tip: RouteTip) => `${tip.name ?? ''}${tip.text}`

/** Opens a chapter of "By chapter", brings the piece asked for into view and makes it glow. */
function openChapter(i: number, piece: string) {
  const el = document.getElementById(chapterId(i))
  if (!(el instanceof HTMLDetailsElement)) return
  const list = el.closest('.roadmap-chapters')
  if (list instanceof HTMLDetailsElement) list.open = true
  // Only the chapter asked for stays open, so the page lands on it.
  for (const other of list?.querySelectorAll<HTMLDetailsElement>('.roadmap-chapter') ?? [])
    other.open = other === el
  const item = [...el.querySelectorAll<HTMLElement>('[data-piece]')].find(
    (x) => x.dataset.piece === piece,
  )
  const target = item ?? el
  target.scrollIntoView({ behavior: 'smooth', block: item ? 'center' : 'start' })
  if (!item) return
  // Restarted on each choice, so choosing the same piece again glows again.
  item.classList.remove('roadmap-flash')
  void item.offsetWidth
  item.classList.add('roadmap-flash')
  item.addEventListener('animationend', () => item.classList.remove('roadmap-flash'), {
    once: true,
  })
}

/** A stretch's name: the story trophy it starts from and where that falls, or the start. */
function chapterLabel(t: Translate, game: RoadmapGame, after: string | null) {
  if (!after) return { title: t('chapterStart'), place: '' }
  const line = game.guide?.storyline
  const from = game.guide?.trophyPlaces?.find((p) => trophyMatches({ name: after }, p.trophy))?.from
  return {
    // The guide names the trophy in pt-BR: the list's own entry gives it in the player's language.
    title: t('chapterAfter', {
      trophy: trophyName(game.trophies.find((x) => trophyMatches(x, after)) ?? { name: after }),
    }),
    place: line && from !== undefined ? placeAt(t, line, from) : '',
  }
}

/**
 * Where each piece of a collection is, as an index: its name and the stretch it is in. The steps
 * stay in "By chapter", beside the stretch's other tips, where they read in order.
 */
function StretchIndex({
  tips,
  game,
  title,
}: {
  tips: RouteTip[]
  game: RoadmapGame
  title: string
}) {
  const t = useMessages(messages)
  const milestones = game.guide?.milestones ?? []
  if (!tips.length) return null
  return (
    <section className="roadmap-tips-group">
      <b className="roadmap-tips-title">{title}</b>
      <ul className="roadmap-index">
        {tips.map((tip) => {
          const i = milestones.findIndex((m) => m.tips.includes(tip))
          const label = chapterLabel(t, game, milestones[i]?.after ?? null)
          return (
            <li key={`${tip.name ?? ''}${tip.text}`}>
              <button type="button" onClick={() => openChapter(i, tipKey(tip))} disabled={i < 0}>
                <strong>{tip.name ?? tip.text}</strong>
                {/* The piece's own place reads better than where its stretch starts. */}
                <span>
                  {tip.where ? <GuideText text={tip.where} /> : label.place || label.title}
                </span>
                <Icon name="chevron-right" />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Every stretch of the game in order, with what to collect and watch for in it: the same tips the
 * player is sent as they reach each one. The stretch the player is in opens first. */
function RoadmapChapters({ game }: { game: RoadmapGame }) {
  const t = useMessages(messages)
  const milestones = game.guide?.milestones ?? []
  if (!milestones.length) return null
  const earned = game.trophies.filter((x) => x.earned)
  const reached = milestones.reduce(
    (at, m, i) => (!m.after || earned.some((x) => trophyMatches(x, m.after ?? '')) ? i : at),
    0,
  )
  return (
    <details className="roadmap-chapters">
      <summary>
        <Icon name="list" />
        {t('chapters')}
        <Icon name="chevron-down" />
      </summary>
      {milestones.map((m, i) => {
        const label = chapterLabel(t, game, m.after)
        return (
          <details
            key={m.after ?? 'start'}
            id={chapterId(i)}
            className="roadmap-chapter"
            open={i === reached}
          >
            <summary>
              <b>{label.title}</b>
              {label.place && <span>{label.place}</span>}
              {/* Each chapter opens: the arrow says so, and turns when it is open. */}
              <Icon name="chevron-right" className="roadmap-chapter-arrow" />
            </summary>
            <RoadmapTipsList tips={m.tips} trophies={game.trophies} />
          </details>
        )
      })}
    </details>
  )
}

/** What the whole phase is about, apart from any trophy; it changes only with the phase. */
function RoadmapPhase({ game, trophy }: { game: RoadmapGame; trophy: Trophy }) {
  const t = useMessages(messages)
  const phase = trophyAdvice(trophy, game.guide).phase
  const plan = phase ? phasePlan(phase.goal, game.trophies) : ''
  if (!phase || !plan) return null
  return (
    <details className="roadmap-phase" key={phase.phase}>
      <summary>
        <span className="roadmap-phase-title">
          <b>{t('phasePlan')}</b> {phase.phase}
        </span>
        <Icon name="chevron-down" />
      </summary>
      <GuideText text={plan} />
    </details>
  )
}

// Guides that say a step can be played again (mission or chapter select).
const REPLAY =
  /sele[cç][aã]o de (?:miss|cap[ií]t|epis|fase)|(?:mission|chapter|episode|level) select/i

function replayable(guide: RoadmapGame['guide']) {
  const text = [guide?.overview, guide?.postgame, ...(guide?.roadmap ?? []).map((p) => p.goal)]
  return text.some((x) => !!x && REPLAY.test(x))
}

type When = NonNullable<ReturnType<typeof trophyWhen>>
type Translate = ReturnType<typeof useMessages<typeof messages>>

// A step in words: the start of the game before the first one, after the story past the last.
function placeAt(t: Translate, where: { unit: StoryUnit; total: number }, n: number) {
  if (n <= 0) return t('placeStart')
  if (n > where.total) return t('placeAfter')
  return t(`place.${where.unit}`, { n })
}

// A count or a collection: its range, then where it closes at the player's pace. A pace needs
// progress on the trophy; without it the guide's range is all there is to say.
function rangeLine(t: Translate, when: When, counted: boolean) {
  const end = when.to ?? when.from
  const first = when.after
    ? [t('whenAfter', { place: placeAt(t, when, when.from) })]
    : [t('whenRange', { span: t(`span.${when.unit}`, { from: when.from, to: end }) })]
  if (!counted) return first
  if (when.late) return when.after ? first : [...first, t('whenLate')]
  if (when.expected === end) return first
  return [...first, t('whenPace', { place: placeAt(t, when, when.expected) })]
}

// A trophy of a single moment: where it happens, or that it is behind when a later one was earned.
// Where the player is now stays unsaid: their trophies only say where they have been at least.
function momentLine(t: Translate, when: When, natural: boolean, replay: boolean) {
  const place = placeAt(t, when, when.from)
  if (when.behind)
    return [
      replay
        ? t('whenBehind', { place, units: t(`unit.${when.unit}`, { count: 2 }) })
        : t('whenBehindNoReplay', { place }),
    ]
  return [t(natural ? 'whenAtNatural' : 'whenAt', { place })]
}

// A trophy the guide does not place: where players usually got it, or that the story brings it.
function unplacedLine(t: Translate, trophy: Trophy, game: RoadmapGame, natural: boolean) {
  const usual = usualStep(trophy, game.guide)
  const story = game.guide?.storyline
  const seen =
    usual && story
      ? [t('whenUsuallyGet', { place: placeAt(t, story, usual.step), count: usual.players })]
      : []
  return natural ? [t('whenStory'), ...seen] : seen
}

// A long trophy whose end the guide does not give: where it starts and where players closed it.
function openLine(t: Translate, when: When) {
  const start = t('whenStart', { place: placeAt(t, when, when.from) })
  if (!when.usually) return [start]
  const place = placeAt(t, when, when.usually.step)
  return [start, t('whenUsually', { place, count: when.usually.players })]
}

/** When an open trophy happens along the game, from the guide's places; the map uses the same steps. */
function TrophyWhen({ trophy, game }: { trophy: Trophy; game: RoadmapGame }) {
  const t = useMessages(messages)
  if (trophy.earned || trophy.groupId !== 'default' || trophy.type === 'platinum') return null
  const base = game.trophies.filter((x) => x.groupId === 'default')
  const when = trophyWhen(trophy, base, game.guide)
  const natural = trophyKind(trophy, game.guide) === 'natural'
  const parts = !when
    ? unplacedLine(t, trophy, game, natural)
    : when.open
      ? openLine(t, when)
      : when.to !== undefined && when.to > when.from
        ? rangeLine(t, when, !!trophy.progressValue)
        : momentLine(t, when, natural, replayable(game.guide))
  if (!parts.length) return null
  return <p className="roadmap-progress roadmap-when">{parts.join(' ')}</p>
}

/** What an open trophy still depends on, from the guide's graph: the steps before it, in order. */
function TrophyNeedsLine({ trophy, game }: { trophy: Trophy; game: RoadmapGame }) {
  const t = useMessages(messages)
  if (trophy.groupId !== 'default' || trophy.type === 'platinum') return null
  const needs = trophyNeeds(trophy, game.trophies, game.guide)
  if (!needs) return null
  if (needs.lost)
    return <p className="roadmap-progress roadmap-needs">{t('needsLost', { step: needs.lost })}</p>
  const or = new Intl.ListFormat(getLocale(), { type: 'disjunction' })
  const and = new Intl.ListFormat(getLocale(), { type: 'conjunction' })
  const parts = [
    ...(needs.steps.length
      ? [t('needs', { steps: and.format(needs.steps.map((s) => or.format(s))) })]
      : []),
    ...(needs.closesAt ? [t('needsUntil', { step: needs.closesAt })] : []),
  ]
  return <p className="roadmap-progress roadmap-needs">{parts.join(' ')}</p>
}

/** What the trophy asks for and where it stands: beside the trophy, under its name. */
function TrophyFacts({ trophy, game }: { trophy: Trophy; game: RoadmapGame }) {
  const t = useMessages(messages)
  const hidden = trophy.hidden && !trophy.earned
  return (
    <div className="roadmap-facts">
      <p className="roadmap-objective">
        <Icon name="target" />
        <b>{t('guidance')}</b>
        <span>{hidden ? t('secretNote') : trophyDetail(trophy)}</span>
      </p>
      {!hidden && (
        <>
          {trophy.progressValue != null && trophy.progressTarget != null && (
            <PsnProgress value={trophy.progressValue} target={trophy.progressTarget} />
          )}
          <TrophyWhen trophy={trophy} game={game} />
          <TrophyNeedsLine trophy={trophy} game={game} />
        </>
      )}
    </div>
  )
}

function TrophyStep({
  trophy,
  game,
  suggested,
}: {
  trophy: Trophy
  game: RoadmapGame
  suggested: boolean
}) {
  const hidden = trophy.hidden && !trophy.earned
  return (
    <article
      className={`roadmap-content roadmap-step${suggested ? ' is-suggested' : ''}`}
      id="roadmap-advice"
    >
      {!hidden && <TrophyAdvice trophy={trophy} game={game} />}
      {!hidden && game.np && <TrophyComments np={game.np} trophy={trophy.id} />}
    </article>
  )
}

function RoadmapBackdrop({ game }: { game: RoadmapGame }) {
  const art =
    game.game.art_url ??
    (game.game.screenshot_ids?.[0]
      ? image(game.game.screenshot_ids[0], 't_1080p')
      : game.game.cover_url)
  const [failedArt, setFailedArt] = useState<string | null>(null)
  return (
    <>
      {art && failedArt !== art && (
        <img className="roadmap-scene" src={art} alt="" onError={() => setFailedArt(art)} />
      )}
      <div className="roadmap-horizon" aria-hidden="true" />
    </>
  )
}

function RoadmapLandscape({
  game,
  selected,
  suggested,
}: {
  game: RoadmapGame
  selected: Trophy
  suggested: boolean
}) {
  const t = useMessages(messages)
  const hidden = selected.hidden && !selected.earned
  const kind = trophyKind(selected, game.guide)
  return (
    <div className="roadmap-landscape">
      <div className="roadmap-destination" data-tier={selected.type} key={anchor(selected)}>
        <span className="roadmap-destination-art">
          <TrophyArt url={hidden ? undefined : selected.iconUrl} eager />
        </span>
        <span className="roadmap-destination-copy">
          <span className="roadmap-state">
            {selected.earned ? t('earned') : suggested ? t('suggestion') : t('selected')}
          </span>
          <h3>{hidden ? t('secret') : trophyName(selected)}</h3>
          <span className="roadmap-destination-meta">
            <span className="roadmap-destination-type">
              <TrophyMedal type={selected.type} />
              {t(selected.type === 'platinum' ? 'platinumType' : selected.type)}
            </span>
            {!hidden && kind && <span className={`roadmap-kind ${kind}`}>{t(`kind.${kind}`)}</span>}
            {!hidden && !selected.earned && (
              <RoadmapSignal
                missable={!!trophyAdvice(selected, game.guide).warning}
                final={selected.type === 'platinum'}
              />
            )}
          </span>
        </span>
      </div>
    </div>
  )
}

function RoadmapFocus({
  game,
  selected,
  target,
  route,
  choose,
  hint = false,
  onSwiped,
}: {
  game: RoadmapGame
  selected: Trophy
  target?: Trophy
  /** The track the selected trophy is on, in order: a swipe on the card goes to the one beside. */
  route?: Trophy[]
  choose?: (trophy: Trophy) => void
  /** Show, once, that the card and the road swipe; `onSwiped` says a swipe happened. */
  hint?: boolean
  onSwiped?: () => void
}) {
  const t = useMessages(messages)
  // The card slides to show it swipes only once it is on screen: below the road it may not be yet.
  const card = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = card.current
    if (!hint || !el || typeof IntersectionObserver === 'undefined') return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setInView(true)
        watch.disconnect()
      },
      { threshold: 0.4 },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [hint])
  const swipe = useSwipe((direction) => {
    onSwiped?.()
    const at = route?.indexOf(selected) ?? -1
    const next = at < 0 ? undefined : route?.[at + direction]
    if (next) choose?.(next)
  })
  return (
    <div
      id="roadmap-focus"
      ref={card}
      className={`roadmap-focus${hint && inView ? ' is-hinting' : ''}`}
      {...(route && choose ? swipe : {})}
    >
      {hint && (
        <p className="roadmap-swipe-hint">
          <Icon name="swap" />
          {t('route.swipeHint')}
        </p>
      )}
      <div className="roadmap-focus-side">
        <RoadmapLandscape game={game} selected={selected} suggested={target === selected} />
        <TrophyFacts key={anchor(selected)} trophy={selected} game={game} />
      </div>
      <TrophyStep
        key={anchor(selected)}
        trophy={selected}
        game={game}
        suggested={target === selected}
      />
    </div>
  )
}

function RoadmapSignal({ missable, final }: { missable: boolean; final: boolean }) {
  const t = useMessages(messages)
  if (missable)
    return (
      <span className="roadmap-route-risk">
        <Icon name="warning" />
        {t('missable')}
      </span>
    )
  if (final)
    return (
      <span className="roadmap-route-finale">
        <TrophyMedal type="platinum" />
        {t('finale')}
      </span>
    )
  return null
}

function RoadmapNavigation({
  game,
  ordered,
  selected,
  target,
  choose,
  hint = false,
  onSwiped,
}: {
  hint?: boolean
  onSwiped?: () => void
  game: RoadmapGame
  ordered: Trophy[]
  selected: Trophy
  target?: Trophy
  choose: (trophy: Trophy) => void
}) {
  const t = useMessages(messages)
  const platinum = ordered.find((x) => x.groupId === 'default' && x.type === 'platinum')
  const first = ordered[0]
  const extra = selected.groupId !== 'default'
  const route = ordered.filter((x) => (x.groupId !== 'default') === extra)
  const extras = ordered.filter((x) => x.groupId !== 'default')
  return (
    <section className="roadmap-campaign" aria-label={t('campaign')}>
      <RoadmapBackdrop game={game} />
      <div className="roadmap-endpoints">
        <button
          type="button"
          className="roadmap-origin"
          onClick={() => {
            if (first) choose(first)
          }}
        >
          <Icon name="compass" />
          <span>
            {t('origin')}
            <small>
              {t('confirmedCount', {
                count: ordered.filter((x) => x.earned && x.groupId === 'default').length,
              })}
            </small>
          </span>
        </button>
        <span className="roadmap-endpoint-line" aria-hidden="true" />
        {platinum && (
          <button type="button" className="roadmap-finish" onClick={() => choose(platinum)}>
            <span>
              <small>{t('destination')}</small>
              <strong>{t('finale')}</strong>
            </span>
            <TrophyArt
              url={platinum.hidden && !platinum.earned ? undefined : platinum.iconUrl}
              eager
            />
          </button>
        )}
      </div>
      <RoadmapForward
        key={String(extra)}
        game={game}
        pending={route}
        order={ordered}
        complete
        selected={selected}
        target={target}
        choose={choose}
        hint={hint}
        onSwiped={onSwiped}
        tracks={
          !!extras.length && (
            <RouteTracks
              extra={extra}
              count={extras.length}
              base={() => choose(target?.groupId === 'default' ? target : first)}
              dlc={() => choose(extras[0])}
            />
          )
        }
      />
      <div className="roadmap-map-note">
        <p>{t(route.some((x) => x.earned) ? 'historyMapNote' : 'mapNote')}</p>
        <a href="#roadmap-focus" className="roadmap-map-advice">
          <Icon name="chevron-down" />
          {t('readAdvice')}
        </a>
        {target && selected !== target && (
          <button type="button" className="quiet" onClick={() => choose(target)}>
            <Icon name="target" />
            {t('resume')}
          </button>
        )}
      </div>
    </section>
  )
}

/** The base game's route or the additional content's, beside the route's arrows. */
function RouteTracks({
  extra,
  count,
  base,
  dlc,
}: {
  extra: boolean
  count: number
  base: () => void
  dlc: () => void
}) {
  const t = useMessages(messages)
  return (
    <fieldset className="segmented roadmap-tracks">
      <legend className="sr-only">{t('track')}</legend>
      <button type="button" aria-pressed={!extra} onClick={() => extra && base()}>
        {t('baseTrack')}
      </button>
      <button type="button" aria-pressed={extra} onClick={() => !extra && dlc()}>
        {t('dlcTrack', { count })}
      </button>
    </fieldset>
  )
}

/** A missable still open: a warning badge on the ring. */
function RouteAlert({ on }: { on: boolean }) {
  if (!on) return null
  return (
    <span className="roadmap-route-alert" aria-hidden="true">
      <Icon name="warning" />
    </span>
  )
}

/** Under a stop's name: earned (and when), the missable word for screen readers, or the finale. */
function RouteStatus({
  trophy,
  missable,
  final,
}: {
  trophy: Trophy
  missable: boolean
  final: boolean
}) {
  const t = useMessages(messages)
  if (trophy.earned)
    return (
      <>
        <span className="sr-only">{t('routeEarned')}</span>
        {earnedTimestamp(trophy) === undefined && <small>{t('undated')}</small>}
      </>
    )
  // The ring carries the warning; the word stays for screen readers.
  if (missable) return <span className="sr-only">{t('missable')}</span>
  return <RoadmapSignal missable={false} final={final} />
}

function RouteNumber({ trophy, index }: { trophy: Trophy; index: number }) {
  if (trophy.earned) return <Icon name="check" />
  if (trophy.type === 'platinum') return <TrophyMedal type="platinum" />
  return String(index + 1).padStart(2, '0')
}

function EarnedDate({ trophy }: { trophy: Trophy }) {
  const t = useMessages(messages)
  const time = earnedTimestamp(trophy)
  return time === undefined ? (
    <small>{t('undated')}</small>
  ) : (
    <time dateTime={new Date(time).toISOString()}>
      {new Date(time).toLocaleString(getLocale())}
    </time>
  )
}

function roadmapRisk(game: RoadmapGame, trophy: Trophy) {
  if (trophy.hidden || trophy.earned) return false
  return !!trophyAdvice(trophy, game.guide).warning
}

function measuredRoadGeometry(first: HTMLElement | null) {
  const pin = first?.querySelector('.roadmap-route-pin')?.getBoundingClientRect()
  const firstRect = first?.getBoundingClientRect()
  const second = first?.nextElementSibling
  const secondPin = second?.querySelector('.roadmap-route-pin')?.getBoundingClientRect()
  return pin?.width && firstRect
    ? {
        x: pin.left - firstRect.left + pin.width / 2,
        rim: pin.width / 2 + 6,
        low: pin.top - firstRect.top + pin.height / 2,
        high:
          secondPin && second
            ? secondPin.top - second.getBoundingClientRect().top + secondPin.height / 2
            : pin.top - firstRect.top + pin.height / 2,
        stops: measuredStops(first?.parentElement ?? null),
      }
    : undefined
}

/**
 * Every stop's centre and rim inside its own column, since natural trophies are drawn smaller. The
 * road ends at a natural stop's border; the marker (`ring`) always goes round the outer ring line,
 * which a natural stop shows once selected.
 */
function measuredStops(track: HTMLElement | null, ring = false): RoadStopGeometry[] | undefined {
  const items = track ? [...track.querySelectorAll<HTMLElement>(':scope > li')] : []
  const stops = items.map((item) => {
    const box = item.getBoundingClientRect()
    const pin = item.querySelector('.roadmap-route-pin')?.getBoundingClientRect()
    // Big stops wear a 6px halo outside their border; small natural ones end at the border. It goes
    // by the kind, not the selection, so the road holds still while the selection moves along it.
    const halo = ring || item.dataset.kind !== 'natural' ? 6 : 0
    return pin?.width
      ? {
          x: pin.left - box.left + pin.width / 2,
          y: pin.top - box.top + pin.height / 2,
          rim: pin.width / 2 + halo,
        }
      : undefined
  })
  return stops.length && stops.every(Boolean) ? (stops as RoadStopGeometry[]) : undefined
}

/** Under a stop's name: what the trophy asks of the player. */
function RouteKind({ kind }: { kind?: TrophyKind }) {
  const t = useMessages(messages)
  if (!kind) return null
  return <small className="roadmap-route-kind">{t(`kind.${kind}`)}</small>
}

function RoadmapForward({
  pending,
  selected,
  choose,
  game,
  complete = false,
  order,
  target,
  tracks,
  hint = false,
  onSwiped,
}: {
  /** Nudge the road once, to show it swipes; `onSwiped` says a swipe happened. */
  hint?: boolean
  onSwiped?: () => void
  target?: Trophy
  /** Beside the arrows: the switch between the base game's route and the additional content's. */
  tracks?: ReactNode
  game: RoadmapGame
  pending: Trophy[]
  selected: Trophy
  choose: (trophy: Trophy) => void
  complete?: boolean
  order: Trophy[]
}) {
  const t = useMessages(messages)
  const rail = useRef<HTMLOListElement>(null)
  const position = useRef<number | null>(null)
  // How many stops one page of the road shows, as last measured: a swipe turns a whole page.
  const perPage = useRef(1)
  const at = pending.indexOf(selected)
  // Swiping the road turns the page: forward to the first stop of the next one, back to the first
  // of the one before.
  const swipe = useSwipe((direction) => {
    onSwiped?.()
    const columns = perPage.current
    const page = Math.floor(Math.max(0, at) / columns) + direction
    const next = pending[Math.min(pending.length - 1, Math.max(0, page * columns))]
    if (next && next !== selected) choose(next)
  })
  const signature = pending.map(anchor).join('|')
  const previousRoute = useRef(signature)
  useLayoutEffect(() => {
    const track = rail.current
    if (!track) return
    let frame = 0
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const place = (resizing = false) => {
      cancelAnimationFrame(frame)
      const first = track.querySelector<HTMLElement>('li')
      const width = first?.getBoundingClientRect().width || first?.offsetWidth || 0
      if (!width || !track.clientWidth) return
      const geometry = measuredRoadGeometry(first)
      const columns = Math.max(1, Math.round(track.clientWidth / width))
      perPage.current = columns
      const page = Math.floor(Math.max(0, at) / columns)
      const tail = (columns - (pending.length % columns)) % columns
      track.style.setProperty('--roadmap-tail', `${tail * width}px`)
      track.querySelectorAll<SVGSVGElement>('.roadmap-route-line').forEach((svg, index) => {
        svg.setAttribute('viewBox', `0 0 ${width} 150`)
        svg.querySelectorAll('path').forEach((path) => {
          path.setAttribute('d', roadSegment(index, width, geometry))
        })
      })
      const marker = geometry && { ...geometry, stops: measuredStops(track, true) }
      const paint = (value: number, scroll: number) => {
        position.current = value
        const point = roadPoint(value, width, marker)
        track.style.setProperty('--roadmap-cursor-x', `${point.x - 6}px`)
        track.style.setProperty('--roadmap-cursor-y', `${point.y - 6}px`)
        track.scrollTo?.({ left: scroll, behavior: 'auto' })
        track.dataset.positioned = 'true'
      }
      const destination = roadStop(Math.max(0, at), columns)
      const targetScroll = page * columns * width
      if (position.current === null || resizing || motion.matches) {
        paint(destination, targetScroll)
        return
      }
      const from = position.current
      const scrollFrom = track.scrollLeft
      const start = performance.now()
      const tick = (now: number) => {
        const fraction = Math.min(1, Math.max(0, (now - start) / 240))
        paint(
          from + (destination - from) * fraction,
          scrollFrom + (targetScroll - scrollFrom) * fraction,
        )
        if (fraction < 1) frame = requestAnimationFrame(tick)
      }
      paint(from, scrollFrom)
      frame = requestAnimationFrame(tick)
    }
    place(previousRoute.current !== signature)
    previousRoute.current = signature
    let measured = `${track.clientWidth}:${track.querySelector<HTMLElement>('li')?.offsetWidth}`
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            const size = `${track.clientWidth}:${track.querySelector<HTMLElement>('li')?.offsetWidth}`
            if (size === measured) return
            measured = size
            place(true)
          })
    const reduce = () => {
      if (motion.matches) place(true)
    }
    motion.addEventListener('change', reduce)
    observer?.observe(track)
    if (track.firstElementChild) observer?.observe(track.firstElementChild)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      motion.removeEventListener('change', reduce)
    }
  }, [at, pending.length, signature])
  return (
    <div className="roadmap-forward">
      <div className="roadmap-forward-heading">
        <div>
          <h4>
            {pending[0]?.groupId !== 'default' && pending.length
              ? t('dlc')
              : complete
                ? t('routeComplete')
                : pending.length
                  ? t('ahead')
                  : t('stageDone')}
          </h4>
        </div>
        <div className="roadmap-route-controls">
          {tracks}
          <button
            className="quiet"
            type="button"
            aria-label={t('previous')}
            disabled={at <= 0}
            onClick={() => choose(pending[at - 1])}
          >
            <Icon name="chevron-left" />
          </button>
          <button
            className="quiet"
            type="button"
            aria-label={t('next')}
            disabled={at >= pending.length - 1}
            onClick={() => choose(pending[Math.max(0, at + 1)])}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>
      {!!pending.length && (
        <ol
          className={`roadmap-route${hint ? ' is-hinting' : ''}`}
          style={{ '--roadmap-stops': Math.min(5, pending.length) } as CSSProperties}
          ref={rail}
          {...swipe}
          aria-label={t(complete ? 'routeComplete' : 'ahead')}
        >
          {pending.map((trophy, i) => {
            const hidden = trophy.hidden && !trophy.earned
            const current = selected === trophy
            const missable = roadmapRisk(game, trophy)
            const final = trophy.type === 'platinum'
            const kind = hidden ? undefined : trophyKind(trophy, game.guide)
            const path = roadSegment(i, 180)
            return (
              <li
                key={anchor(trophy)}
                data-trophy={anchor(trophy)}
                className={current ? 'is-current' : ''}
                data-missable={missable}
                data-final={final}
                data-earned={trophy.earned}
                data-suggested={target === trophy}
                data-kind={kind}
              >
                <svg
                  className="roadmap-route-line"
                  viewBox="0 0 180 150"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path className="roadmap-road-bed" d={path} />
                  <path className="roadmap-road-edge" d={path} />
                  <path className="roadmap-road-trail" d={path} />
                </svg>
                <button
                  type="button"
                  aria-pressed={current}
                  tabIndex={current ? 0 : -1}
                  onClick={() => choose(trophy)}
                >
                  <span className="roadmap-route-pin">
                    <span className="roadmap-route-art">
                      <TrophyArt url={hidden ? undefined : trophy.iconUrl} eager />
                    </span>
                    <span className="roadmap-route-number" aria-hidden="true">
                      <RouteNumber trophy={trophy} index={order.indexOf(trophy)} />
                    </span>
                    <RouteAlert on={missable && !trophy.earned} />
                  </span>
                  <span className="roadmap-route-caption">
                    <span className="roadmap-route-name">
                      {hidden ? t('secret') : trophyName(trophy)}
                    </span>
                    <RouteKind kind={kind} />
                    {target === trophy && !trophy.earned && (
                      <small className="roadmap-suggested-label">{t('suggestion')}</small>
                    )}
                    <RouteStatus trophy={trophy} missable={missable} final={final} />
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

const RoadmapOngoing = memo(function RoadmapOngoing({
  game,
  choose,
}: {
  game: RoadmapGame
  choose: (trophy: Trophy) => void
}) {
  const t = useMessages(messages)
  const objectives = useMemo(
    () => ongoingObjectives(game.trophies, game.guide),
    [game.trophies, game.guide],
  )
  if (!objectives.length) return null
  return (
    <aside className="roadmap-ongoing" aria-label={t('ongoing')}>
      <header>
        <Icon name="target" />
        <h4>{t('ongoing')}</h4>
      </header>
      <p>{t('ongoingNote')}</p>
      <ul>
        {objectives.map(({ trophy, basis, warning, early }) => (
          <li key={anchor(trophy)} data-missable={!!warning}>
            <button
              type="button"
              className="roadmap-ongoing-select"
              onClick={() => choose(trophy)}
              aria-label={trophyName(trophy)}
            >
              <span className="roadmap-ongoing-art">
                <TrophyArt url={trophy.iconUrl} />
              </span>
              <span>
                <strong>{trophyName(trophy)}</strong>
                <small>{t(basis)}</small>
              </span>
              <Icon name="chevron-right" />
            </button>
            {early && (
              <p>
                <GuideText text={early} />
              </p>
            )}
            {warning && (
              <p className="roadmap-ongoing-warning">
                <Icon name="warning" />
                <GuideText text={warning.when} />
              </p>
            )}
            {trophy.progressValue != null &&
              trophy.progressTarget != null &&
              trophy.progressValue >= 0 &&
              trophy.progressValue <= trophy.progressTarget && (
                <p className="roadmap-ongoing-progress">
                  {t('counterProgress', {
                    value: trophy.progressValue,
                    target: trophy.progressTarget,
                  })}
                </p>
              )}
          </li>
        ))}
      </ul>
    </aside>
  )
})

// Hidden trophies show in full, as in the trophy list: hiding spoilers is for a profile setting that
// covers every screen, not for this map alone.
function roadmapView(source: RoadmapGame, inspecting: boolean): RoadmapGame {
  const trophies = source.trophies.map((trophy) => ({
    ...trophy,
    hidden: false,
    ...(inspecting
      ? { earned: false, earnedAt: undefined, progressValue: undefined, progressRate: undefined }
      : {}),
  }))
  return { ...source, ...(inspecting ? { focus: null } : {}), trophies }
}

function roadmapFocus(game: RoadmapGame, done: boolean) {
  if (done || game.guide?.unobtainable) return undefined
  return game.focus?.trophy
}

/** One trophy on the route: its mark (earned, next, to do, missable), its art and name. */
function RouteStop({
  trophy,
  game,
  selected,
  next,
  onPick,
}: {
  trophy: Trophy
  game: RoadmapGame
  selected: boolean
  next: boolean
  onPick: (trophy: Trophy) => void
}) {
  const t = useMessages(messages)
  const advice = trophyAdvice(trophy, game.guide)
  const kind = trophyKind(trophy, game.guide)
  const state = trophy.earned ? 'is-earned' : next ? 'is-next' : advice.warning ? 'is-risk' : ''
  return (
    <li className={`jroute-stop ${state}`.trim()}>
      <button
        type="button"
        aria-pressed={selected}
        aria-current={next ? 'step' : undefined}
        onClick={() => onPick(trophy)}
      >
        <span className="jroute-node" aria-hidden="true">
          {trophy.earned ? <Icon name="check" /> : advice.warning ? <Icon name="warning" /> : null}
        </span>
        <span className="jroute-art">
          <TrophyArt url={trophy.iconUrl} />
        </span>
        <span className="jroute-copy">
          {next && <small className="jroute-tag is-next">{t('route.next')}</small>}
          <b>{trophyName(trophy)}</b>
          <span className="jroute-meta">
            <span className={`jroute-tier is-${trophy.type}`}>
              {t(`route.tier.${trophy.type}`)}
            </span>
            {kind && <span className={`jroute-kind is-${kind}`}>{t(`kind.${kind}`)}</span>}
            {advice.warning && !trophy.earned && (
              <span className="jroute-risk">{t('missable')}</span>
            )}
          </span>
        </span>
        <Icon name="chevron-right" />
      </button>
    </li>
  )
}

/** What natural, hunt and grind mean, over the route that tags each trophy with one: behind an ⓘ,
 * so the route starts right away; one tap unfolds it. */
function RouteLegend() {
  const t = useMessages(messages)
  const [open, setOpen] = useState(false)
  return (
    <div className="jroute-legend-wrap">
      <button
        type="button"
        className="jroute-legend-toggle"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="info" /> {t('route.legend')}
      </button>
      {open && (
        <dl className="jroute-legend" aria-label={t('route.legend')}>
          {(['natural', 'hunt', 'grind'] as const).map((kind) => (
            <div key={kind}>
              <dt className={`jroute-kind is-${kind}`}>{t(`kind.${kind}`)}</dt>
              <dd>{t(`route.kindHint.${kind}`)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

/** A large screen's journey: the whole route as one list in the guide's order (the earned
 * trophies folded at its top) beside the chosen trophy. */
function RouteBoard({
  game,
  ordered,
  selected,
  next,
  choose,
}: {
  game: RoadmapGame
  ordered: Trophy[]
  selected: Trophy
  next?: Trophy
  choose: (trophy: Trophy) => void
}) {
  const t = useMessages(messages)
  // The base game ends at its platinum, always last; additional content is its own list after it.
  const base = ordered.filter((x) => x.groupId === 'default')
  const route = [
    ...base.filter((x) => x.type !== 'platinum'),
    ...base.filter((x) => x.type === 'platinum'),
  ]
  const extra = ordered.filter((x) => x.groupId !== 'default')
  const earned = route.filter((x) => x.earned)
  const left = route.filter((x) => !x.earned)
  const [open, setOpen] = useState(false)
  const showEarned = open || earned.includes(selected)
  return (
    <div className="jroute-board">
      <div className="jroute-columns">
        <nav className="jroute-list" aria-label={t('route.label')}>
          {game.guide?.trophyKinds?.length ? <RouteLegend /> : null}
          <section className="jroute-phase">
            {earned.length > 0 && (
              <button
                type="button"
                className="jroute-fold"
                aria-expanded={showEarned}
                onClick={() => setOpen((o) => !o)}
              >
                <Icon name="check" />
                {t('route.earnedFold', { count: earned.length })}
                <Icon name="chevron-down" />
              </button>
            )}
            <ul>
              {[...(showEarned ? earned : []), ...left].map((trophy) => (
                <RouteStop
                  key={anchor(trophy)}
                  trophy={trophy}
                  game={game}
                  selected={selected === trophy}
                  next={next === trophy}
                  onPick={choose}
                />
              ))}
            </ul>
          </section>
          {extra.length > 0 && (
            <section className="jroute-phase jroute-extra">
              <h3 className="jroute-extra-title">
                <Icon name="layers" /> {t('route.dlc')}
              </h3>
              <ul>
                {extra.map((trophy) => (
                  <RouteStop
                    key={anchor(trophy)}
                    trophy={trophy}
                    game={game}
                    selected={selected === trophy}
                    next={false}
                    onPick={choose}
                  />
                ))}
              </ul>
            </section>
          )}
        </nav>
        <div className="jroute-detail">
          <RoadmapFocus game={game} selected={selected} target={next} />
        </div>
      </div>
    </div>
  )
}

export function TrophyRoadmap({
  game: source,
  preview = false,
  layout = 'path',
}: {
  game: RoadmapGame
  preview?: boolean
  /** `route`: a large screen's board, the phases as a list beside the chosen trophy. */
  layout?: 'path' | 'route'
}) {
  const t = useMessages(messages)
  const inspecting = preview
  const game = useMemo(() => roadmapView(source, inspecting), [source, inspecting])
  const stages = useMemo(
    () => trophyRoadmap(game.trophies, game.guide),
    [game.trophies, game.guide],
  )
  const base = game.trophies.filter((x) => x.groupId === 'default')
  // The platinum counts too, so the numbers add up to the total just above them.
  const parts = (['hunt', 'grind', 'natural', 'platinum'] as const).flatMap((kind) => {
    const count = base.filter((x) =>
      kind === 'platinum' ? x.type === 'platinum' : trophyKind(x, game.guide) === kind,
    ).length
    return count ? [t(`kindCount.${kind}`, { count })] : []
  })
  const classified = base.some((x) => trophyKind(x, game.guide))
  const kindCounts = classified ? parts.join(' · ') : ''
  const done = base.some((x) => x.type === 'platinum' && x.earned)
  const focus = roadmapFocus(game, done)
  const reference = stages.flatMap((s) => s.trophies)
  const ordered = personalRoadmap(reference, game.guide)
  const suggested = ordered.find(
    (x) => !x.earned && x.id === focus?.id && x.groupId === focus.groupId,
  )
  // Inspection still opens a milestone when the engine withholds a recommendation.
  // Only `suggested` may supply recommendation badges and the resume action.
  const defaultSelection =
    suggested ??
    ordered.find((x) => !x.earned && x.type !== 'platinum') ??
    ordered.find((x) => !x.earned) ??
    ordered.find((x) => x.type === 'platinum' && x.groupId === 'default') ??
    ordered.at(-1)
  const [selection, setSelection] = useState<string | null>(null)
  const selected = ordered.find((x) => anchor(x) === selection) ?? defaultSelection
  const stageIndex = stages.findIndex((s) => selected && s.trophies.includes(selected))
  const stage = stages[stageIndex]
  const history = achievementHistory(ordered)
  const past = [...history.dated, ...history.undated]
  // Once per device, on a touch screen: the road and the trophy card swipe sideways.
  const swipeHint = useSwipeHint()
  const choose = useCallback((trophy: Trophy) => {
    setSelection(anchor(trophy))
  }, [])
  const inspect = useCallback(
    (trophy: Trophy) => {
      choose(trophy)
      document.getElementById('roadmap-focus')?.scrollIntoView({ block: 'start' })
    },
    [choose],
  )
  return (
    // data-game lets the usage plugin tell which game a tip rating is about, on any screen.
    <section
      className="trophy-roadmap"
      id="journey-roadmap"
      aria-labelledby="roadmap-heading"
      data-game={source.game.id}
    >
      <header className="roadmap-intro">
        <div>
          <span className="eyebrow">{t('map')}</span>
          <h2 id="roadmap-heading">{t('title')}</h2>
          <p className="roadmap-lead">{inspecting ? t('leadPreview') : t('lead')}</p>
        </div>
        <div className="roadmap-intro-actions">
          <span className="roadmap-total">
            <TrophyMedal type="gold" />
            {inspecting
              ? t('catalogCount', { total: base.length })
              : t('count', { earned: base.filter((x) => x.earned).length, total: base.length })}
          </span>
          {!!kindCounts && <p className="roadmap-kinds">{kindCounts}</p>}
        </div>
      </header>
      {!selected || !stage ? (
        <p>{t('empty')}</p>
      ) : (
        <>
          {layout === 'route' && (
            <RouteBoard
              game={game}
              ordered={ordered}
              selected={selected}
              next={suggested}
              choose={choose}
            />
          )}
          <div className="roadmap-expedition">
            {layout === 'path' && (
              <>
                <RoadmapNavigation
                  game={game}
                  ordered={ordered}
                  selected={selected}
                  target={suggested}
                  choose={choose}
                  hint={swipeHint.show}
                  onSwiped={swipeHint.done}
                />
                <RoadmapFocus
                  game={game}
                  selected={selected}
                  target={suggested}
                  route={ordered.filter(
                    (x) => (x.groupId !== 'default') === (selected.groupId !== 'default'),
                  )}
                  choose={choose}
                  hint={swipeHint.show}
                  onSwiped={swipeHint.done}
                />
                <RoadmapPhase game={game} trophy={selected} />
              </>
            )}
            <RoadmapOngoing game={game} choose={inspect} />
            <RoadmapChapters game={game} />
            {!!past.length && (
              <details className="roadmap-past">
                <summary>
                  <Icon name="check" />
                  {t('past', { count: past.length })}
                  <Icon name="chevron-down" />
                </summary>
                <ul>
                  {past.map((trophy) => (
                    <li key={anchor(trophy)}>
                      <button
                        type="button"
                        aria-pressed={selected === trophy}
                        aria-label={trophyName(trophy)}
                        aria-describedby={
                          trophyDetail(trophy) ? `${anchor(trophy)}-earned-detail` : undefined
                        }
                        onClick={() => choose(trophy)}
                      >
                        <span className="roadmap-earned-art">
                          <TrophyArt url={trophy.iconUrl} />
                          <span className="roadmap-earned-check">
                            <Icon name="check" />
                          </span>
                        </span>
                        <span className="roadmap-earned-copy">
                          <strong>{trophyName(trophy)}</strong>
                          <EarnedDate trophy={trophy} />
                          {trophyDetail(trophy) && (
                            <span id={`${anchor(trophy)}-earned-detail`}>
                              {trophyDetail(trophy)}
                            </span>
                          )}
                        </span>
                        <Icon name="chevron-right" />
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export function TrophyRoadmapSkeleton() {
  return (
    <section className="trophy-roadmap" aria-hidden="true">
      <header className="roadmap-intro">
        <div>
          <Sk w="110px" h={12} />
          <Sk w="200px" h={28} />
        </div>
        <div className="roadmap-intro-actions">
          <Sk w="150px" h={14} />
          <Sk w="120px" h={44} />
        </div>
      </header>
      <div className="roadmap-expedition">
        <div className="roadmap-campaign roadmap-campaign-loading">
          <div className="roadmap-endpoints">
            <Sk w="95px" h={44} />
            <Sk w="95px" h={44} />
          </div>
          <div className="roadmap-forward-heading">
            <Sk w="130px" h={20} />
            <Sk w="92px" h={44} />
          </div>
          <div className="roadmap-loading-path">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="roadmap-loading-stop">
                <span className="roadmap-loading-pin">
                  <Sk w="100%" style={{ height: '100%' }} />
                </span>
                <Sk w="85%" h={18} />
              </div>
            ))}
          </div>
          <Sk w="75%" h={14} />
        </div>
        <div className="roadmap-focus">
          <div className="roadmap-landscape">
            <div className="roadmap-destination">
              <Sk w="64px" h={64} />
              <span className="roadmap-destination-copy">
                <Sk w="60%" h={12} />
                <Sk w="90%" h={32} />
                <Sk w="30%" h={12} />
              </span>
            </div>
          </div>
          <div className="roadmap-content">
            <Sk w="65%" h={24} />
            <Sk w="100%" h={16} />
            <Sk w="90%" h={16} />
            <Sk w="75%" h={16} />
            <Sk w="180px" h={44} />
          </div>
        </div>
        <div className="roadmap-parallel roadmap-parallel-loading">
          <h3>
            <Sk w="160px" h={20} />
          </h3>
          <p>
            <Sk w="75%" h={14} />
          </p>
          <div>
            {[0, 1, 2].map((i) => (
              <div className="roadmap-parallel-placeholder" key={i}>
                <Sk w="40px" h={40} />
                <Sk w="65%" h={18} />
              </div>
            ))}
          </div>
        </div>
        <div className="roadmap-loading-disclosures">
          <Sk w="100%" h={64} />
        </div>
      </div>
    </section>
  )
}
