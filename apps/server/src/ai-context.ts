import { trophyWhen, usualStep } from '../../../shared/journey/places.ts'
import { todaysFocus } from './focus.ts'
import type { GameContext } from './nexo.ts'
import type { User } from './repository/user.ts'

/** The journey's next trophy and why it was picked, with the facts behind it: where it opens in the
 * story and where the app's players usually got it. What Nexo says when asked "why this one?". */
function journeyNext(ctx: GameContext) {
  if (ctx.owned === false) return null
  const focus = todaysFocus(ctx)
  const trophy = focus.trophy
  if (!trophy || !focus.why) return null
  const base = ctx.trophies.filter((t) => t.groupId === 'default')
  const when = trophyWhen(trophy, base, ctx.guide)
  const usual = usualStep(trophy, ctx.guide)
  return {
    trophy: trophy.name,
    why: focus.why,
    unit: when?.unit ?? ctx.guide?.storyline?.unit ?? null,
    opensAt: when?.from ?? null,
    playersAt: usual?.step ?? null,
    players: usual?.players ?? null,
  }
}

// The facts about the game a player is on, as the AI service reads them.
export const aiContext = (ctx: GameContext, user: User) => {
  const next = journeyNext(ctx)
  return {
    game: ctx.game,
    journeyFocus: next?.trophy ?? null,
    journeyNext: next,
    title: ctx.title,
    trophies: ctx.trophies,
    guide: ctx.guide ?? null,
    groups: ctx.groups ?? null,
    hoursPlayed: ctx.hoursPlayed ?? null,
    includeDlcProgress: user.include_dlc_progress === true,
    owned: ctx.owned !== false,
    // Nexo writes in the app's language; an account with none set reads Portuguese.
    locale: user.locale === 'en' ? 'en' : 'pt-BR',
  }
}
