import { type CSSProperties, useState } from 'react'
import { trophyNeeds } from '../../../../shared/journey/graph'
import { trophyMatches } from '../../../../shared/journey/ongoing'
import { type StoryUnit, trophyWhen, usualStep } from '../../../../shared/journey/places'
import { defineMessages, getLocale, Language, useMessages } from '../i18n/i18n'
import { stretchTips, trophyAdvice, trophyKind, trophyMentions } from '../lib/trophy-roadmap'
import { trophyDetail, trophyName } from '../lib/trophy-text'
import type { CurrentGame, GuideDetail, RouteTip, Trophy } from '../lib/types'
import { useSwipe } from '../lib/use-swipe'
import { Icon } from '../ui/icon'
import { GuideText } from '../ui/markdown'
import { TrophyArt } from '../ui/trophy-art'
import { JourneyLink } from './journey-link'
import { TrophyAsks } from './nexo-asks'
import { nexoHref } from './tip'
import { TrophyComments } from './trophy-comments'
import './trophy-roadmap.css'
import { TrophyMedal } from '../ui/trophy-medal'

type RoadmapGame = Pick<CurrentGame, 'game' | 'name' | 'np' | 'trophies' | 'guide' | 'focus'>

const messages = defineMessages({
  [Language.PtBR]: {
    tipsCount: { one: 'Ver {count} ponto do roteiro', other: 'Ver os {count} pontos do roteiro' },
    chapters: 'Por capítulo',
    chapterStart: 'Começo do jogo',
    chapterAfter: 'Depois de {trophy}',
    forTrophy: 'Para o troféu {trophy}',
    where: 'Onde estão',
    stretch: 'Pra aproveitar depois deste troféu',
    titledCount: '{title} ({count})',
    selected: 'Desafio em foco',
    guidance: 'Objetivo',
    missable: 'Perdível',
    finale: 'Platina',
    kind: { natural: 'Natural', hunt: 'Caçada', grind: 'Grind' },
    platinum: 'A conquista final',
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
    playersGot: 'Quem já fez costuma conseguir {place}',
    playersClosed: 'Quem já fez costuma fechar {place}',
    playersCount: { one: '{count} jogador', other: '{count} jogadores' },
    placeStart: 'no início do jogo',
    placeAfter: 'depois da história',
    whenAt: 'Abre {place}.',
    whenAtNatural: 'Você ganha seguindo a história, {place}.',
    whenRange: 'Dá para fazer {span}.',
    whenAfter: 'Dá para começar {place} e terminar depois da história.',
    whenStart: 'Dá para começar {place}.',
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
    bronze: 'Bronze',
    silver: 'Prata',
    gold: 'Ouro',
    platinumType: 'Platina',
  },
  [Language.En]: {
    tipsCount: { one: 'See {count} route point', other: 'See all {count} route points' },
    chapters: 'By chapter',
    chapterStart: 'Start of the game',
    chapterAfter: 'After {trophy}',
    forTrophy: 'For the {trophy} trophy',
    where: 'Where they are',
    stretch: 'To do after this trophy',
    titledCount: '{title} ({count})',
    selected: 'Challenge in focus',
    guidance: 'Objective',
    missable: 'Missable',
    finale: 'Platinum',
    kind: { natural: 'Natural', hunt: 'Hunt', grind: 'Grind' },
    platinum: 'The final achievement',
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
    playersGot: 'Players who did it usually get it {place}',
    playersClosed: 'Players who did it usually close it {place}',
    playersCount: { one: '{count} player', other: '{count} players' },
    placeStart: 'at the start of the game',
    placeAfter: 'after the story',
    whenAt: 'Opens {place}.',
    whenAtNatural: 'You earn it by following the story, {place}.',
    whenRange: 'You can work on it {span}.',
    whenAfter: 'You can start it {place} and finish it after the story.',
    whenStart: 'You can start it {place}.',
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
 * journey's `data-game`. A dislike counts on its own; the reason after it is optional.
 */
function TipRating({ trophy }: { trophy: Trophy }) {
  const t = useMessages(messages)
  const [step, setStep] = useState<'ask' | 'why' | 'note' | 'done'>('ask')
  const [note, setNote] = useState('')
  const label = `roadmap-rate-${trophy.id}`
  return (
    <div className="roadmap-rate" data-trophy={`${trophy.groupId}:${trophy.id}`}>
      {step === 'done' && (
        <p role="status" className="roadmap-rate-thanks">
          <span className="roadmap-rate-burst" aria-hidden="true">
            <Icon name="check" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <i key={i} style={{ '--spark': i } as CSSProperties} />
            ))}
          </span>
          {t('helpfulThanks')}
        </p>
      )}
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
export function RoadmapChapters({ game }: { game: RoadmapGame }) {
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

// A trophy the guide does not place: that the story brings it (where players got it goes below).
function unplacedLine(t: Translate, natural: boolean) {
  return natural ? [t('whenStory')] : []
}

// A long trophy whose end the guide does not give: where it can start.
function openLine(t: Translate, when: When) {
  return [t('whenStart', { place: placeAt(t, when, when.from) })]
}

/** Where the app's players got a trophy ("usually close" for a long one with no end in the guide). */
function PlayersLine({
  step,
  count,
  story,
  open,
}: {
  step: number
  count: number
  story: NonNullable<GuideDetail['storyline']>
  open: boolean
}) {
  const t = useMessages(messages)
  return (
    <p className="roadmap-players">
      <Icon name="users" />
      <span>
        {t(open ? 'playersClosed' : 'playersGot', { place: placeAt(t, story, step) })}
        {' · '}
        <b>{t('playersCount', { count })}</b>
      </span>
    </p>
  )
}

/** When an open trophy happens along the game, from the guide's places; the map uses the same steps. */
function TrophyWhen({ trophy, game }: { trophy: Trophy; game: RoadmapGame }) {
  const t = useMessages(messages)
  if (trophy.earned || trophy.groupId !== 'default' || trophy.type === 'platinum') return null
  const base = game.trophies.filter((x) => x.groupId === 'default')
  const when = trophyWhen(trophy, base, game.guide)
  const natural = trophyKind(trophy, game.guide) === 'natural'
  const parts = !when
    ? unplacedLine(t, natural)
    : when.open
      ? openLine(t, when)
      : when.to !== undefined && when.to > when.from
        ? rangeLine(t, when, !!trophy.progressValue)
        : momentLine(t, when, natural, replayable(game.guide))
  const players = natural ? undefined : usualStep(trophy, game.guide)
  const story = game.guide?.storyline
  if (!parts.length && !(players && story)) return null
  return (
    <>
      {parts.length > 0 && <p className="roadmap-progress roadmap-when">{parts.join(' ')}</p>}
      {/* What the app's players did, on a line of its own: the guide says when a trophy opens,
          players say when it is done (ADR-016). Never for a story trophy. */}
      {players && story && (
        <PlayersLine
          step={players.step}
          count={players.players}
          story={story}
          open={!!when?.open}
        />
      )}
    </>
  )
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

export function RoadmapFocus({
  game,
  selected,
  target,
  route,
  choose,
}: {
  game: RoadmapGame
  selected: Trophy
  target?: Trophy
  /** The track the selected trophy is on, in order: a swipe on the card goes to the one beside. */
  route?: Trophy[]
  choose?: (trophy: Trophy) => void
}) {
  const swipe = useSwipe((direction) => {
    const at = route?.indexOf(selected) ?? -1
    const next = at < 0 ? undefined : route?.[at + direction]
    if (next) choose?.(next)
  })
  return (
    <div id="roadmap-focus" className="roadmap-focus" {...(route && choose ? swipe : {})}>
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
