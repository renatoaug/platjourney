import type { StoryUnit } from '../../../../shared/journey/places'
import { defineMessages, Language, translator } from '../i18n/i18n'

const messages = defineMessages({
  [Language.PtBR]: {
    mission: 'Missão {step}',
    chapter: 'Capítulo {step}',
    episode: 'Episódio {step}',
    act: 'Ato {step}',
    level: 'Nível {step}',
  },
  [Language.En]: {
    mission: 'Mission {step}',
    chapter: 'Chapter {step}',
    episode: 'Episode {step}',
    act: 'Act {step}',
    level: 'Level {step}',
  },
})

/** The same story-unit names on the hero, the road and its chapters. */
export const campaignStep = (unit: StoryUnit, step: number | string) =>
  translator(messages)(unit, { step })
