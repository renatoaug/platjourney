import type { Accent } from '../../../../shared/accent'
import type { Buddy } from '../../../../shared/buddy'
import type { TrophyGraph } from '../../../../shared/journey/graph'
import type { PlayerStep, StoryUnit } from '../../../../shared/journey/places'
import type { Skin } from '../../../../shared/skin'
import type { Locale } from '../i18n/locale'

/** Shapes of the /api payloads the screens share. Screen-specific payloads are typed next to their screen. */

type TrophyType = 'bronze' | 'silver' | 'gold' | 'platinum'
type ByType = Record<TrophyType, number>

export interface Me {
  id: string
  onlineId: string
  avatarUrl?: string
  telegramLinked: boolean
  includeDlcProgress: boolean
  /** Catalog game ids whose hidden trophies this account chose to reveal. */
  revealedTrophyGames?: string[]
  /** The PS Plus tier the player says they have. */
  psPlus?: 'none' | 'essential' | 'extra' | 'deluxe'
  /** The app's accent color picked in Settings. */
  accent?: Accent
  /** The app's skin picked in Settings. */
  skin?: Skin
  /** The buddy picked in Settings and the name given to it (null: its own). */
  buddy?: Buddy
  buddyName?: string | null
  /** Nexo writes this player's automatic notices; off, they are plain and free. */
  aiNotices?: boolean
  /** Whether this instance lets Nexo write notices at all. */
  aiNoticesAvailable?: boolean
  /** Whether this instance has the comments under a trophy turned on. */
  trophyComments?: boolean
  communityVisible?: boolean
  /** The key a browser subscribes to push with; null when the instance has push off. */
  pushKey?: string | null
  nativePush?: boolean
  /** The server can push to the Android app (FCM). */
  androidPush?: boolean
  /** Where the store apps are rated and which address is shared; null hides that row. */
  appLinks?: { android: string | null; ios: string | null; share: string | null }
  /** The language the player chose; null until they pick one. */
  locale?: Locale | null
  telegramBot?: { username: string; name: string } | null
  /** The shared, read-only demo player. */
  demo?: boolean
  /** Nobody signed in: someone reading a public page. */
  visitor?: boolean
  /** The first-visit introduction was finished or skipped (always false for the demo). */
  onboarded?: boolean
  /** The player opened the native app on a phone. */
  hasApp?: boolean
  /** The player opened the web app installed on a phone's home screen. */
  hadPwa?: boolean
}

/** Where a game was saved to the interests from. */
export type InterestSource = 'releases' | 'recommendations' | 'similar' | 'title' | 'search'

/** A catalog game (IGDB row). */
export interface Game {
  id: string
  name: string
  slug?: string
  /** The game's PS Store page, when the catalog knows it. */
  store_url?: string | null
  cover_url?: string
  /** A wide artwork of the game, for backgrounds. */
  art_url?: string | null
  summary?: string
  genres?: string[]
  themes?: string[]
  modes?: string[]
  platforms?: string[]
  rating?: number
  release_year?: number
  aliases?: string[]
  igdb_id?: number
  np_communication_ids?: string[]
  /** IGDB image ids of the game's scenes, for the gallery. */
  screenshot_ids?: string[]
  developers?: string[]
  website?: string | null
  released_at?: string | null
  /** The game's color, read from its picture: tinted surfaces use it. */
  tint?: string | null
}

export interface ProfileSummary {
  onlineId: string
  avatarUrl?: string
  level: number
  levelProgress: number
  earned: ByType
}

export interface Trophy {
  id: number
  name: string
  detail: string
  nameEn?: string
  detailEn?: string
  iconUrl?: string
  hidden?: boolean
  groupId: string
  type: TrophyType
  /** PSN's label in pt-BR (what the model reads); the page shows `rarityTier` in its own language. */
  rarity?: string
  /** 0 ultra rare, 1 very rare, 2 rare, 3 common. */
  rarityTier?: number
  earnedRate?: number
  earned: boolean
  earnedAt?: string
  progressTarget?: number | null
  progressValue?: number | null
  progressRate?: number | null
}

interface ProgressGroup {
  earned: number
  total: number
  remaining?: number
  definedByType?: ByType
  earnedByType?: ByType
}

interface KeyTrophy {
  trophy: string
  why: string
}

/** A platinum guide as the API sends it. */
/** One point of the guide's route; a checklist item has its steps, an older tip only its text. */
export interface RouteTip {
  kind: string
  text: string
  trophy: string | null
  name?: string | null
  where?: string | null
  steps?: string[] | null
  ifMissed?: string | null
}

/** natural: comes by itself. hunt: a specific action. grind: long repetition or count. */
export type TrophyKind = 'natural' | 'hunt' | 'grind'

export interface GuideDetail {
  version?: number
  overview: string
  difficulty: number
  hours: number
  playthroughs: number
  hasMissables: boolean
  hasOnline: boolean
  earlyTips: string[]
  missables: { trophy: string; how: string; when: string }[]
  onlineTrophies: { trophy: string; what: string; boostable: boolean }[]
  easiest?: KeyTrophy | null
  hardest?: KeyTrophy | null
  mostTedious?: KeyTrophy | null
  tricks?: { trophy: string; trick: string; source?: string | null }[]
  /** What each base-game trophy asks of the player; older guides do not have it. */
  trophyKinds?: { trophy: string; kind: TrophyKind }[]
  storyline?: { unit: StoryUnit; total: number } | null
  trophyPlaces?: { trophy: string; from: number; to?: number }[]
  /** Where players usually closed each long trophy, worked out by the server (ADR-015). */
  trophySteps?: PlayerStep[] | null
  /** What each trophy depends on, for games of branching lines (ADR-014). */
  trophyGraph?: TrophyGraph | null
  buggy?: {
    trophy: string
    issue: string
    workaround?: string | null
    reported?: string | null
    status?: string | null
  }[]
  roadmap: { phase: string; goal: string; trophies: string[] }[]
  milestones?: { after: string | null; tips: RouteTip[] }[]
  glossary: { term: string; meaning: string }[]
  collectibles?: string | null
  pointOfNoReturn?: string | null
  autopop?: string | null
  difficultyTrophy?: string | null
  postgame?: string | null
  unobtainable?: string | null
  sources: string[]
}

export interface DeepGuideStats {
  chunks: number
  sources: { source: string; url: string }[]
  indexing: boolean
  indexedAt?: string
}

/** The game being played now, as /api/state and /api/title send it. */
interface JourneyFocus {
  phases: { phase: string; short: string; left: number }[]
  trophy?: Trophy
  trick?: string
  phase?: string
  behind?: boolean
  missable?: { trophy: string; when: string }
}

export interface CurrentGame {
  focus?: JourneyFocus | null
  game: Game
  name: string
  platform: string
  icon?: string
  progress: number
  earned: number
  total: number
  np: string
  /** False for a game outside the library, picked in the chat to talk about before buying. */
  owned?: boolean
  groups?: { base: ProgressGroup; dlc?: ProgressGroup | null; dlcNames?: string[] } | null
  guide?: GuideDetail | null
  deepGuide?: DeepGuideStats | null
  trophies: Trophy[]
  hoursPlayed?: number | null
  /** No guide and nothing researching it: it waits to be written. */
  queued?: boolean
}

export interface Tip {
  id: string
  kind: string
  content: string
  created_at: string
  game?: Game | null
  /** A notice about several games (a digest of deals): the first four, for their covers. */
  games?: Pick<Game, 'id' | 'name' | 'cover_url'>[]
  /** How many games it names: past four, the last cover says how many more. */
  games_count?: number
  /** For a tip a connected assistant saved: which one. */
  assistant?: AssistantKey | null
  tip?: string
  read?: boolean
}

export interface RankingItem {
  game: string
  name: string
  platform: string
  icon?: string
  cover?: string
  /** The wide picture behind the game on the console home, and the game's color. */
  art?: string | null
  tint?: string | null
  progress: number
  remaining: number
  hours?: number
  total: number
  earned: number
  dlc: { earned: number; total: number } | null
  /** The guide's estimate to the platinum, when the server sends it. */
  guideHours?: number | null
  /** The guide's difficulty (1 to 10), when the server sends it. */
  difficulty?: number | null
}

export interface Interest {
  id: string
  game: Game
  position: number
  /** Null for a game never started. */
  progress: number | null
  hours?: number | null
  done: boolean
  /** When Nexo recommended it, for a game saved from its recommendations. */
  recommendedAt?: string | null
  /** When "Nexo decide" picked it as the next platinum; one interest at a time. */
  nextPickAt?: string | null
  /** Where the player saved it from, and when. */
  source?: InterestSource | null
  savedAt?: string | null
  /** Its PS Store price when on sale or in PS Plus (cents). */
  deal?: {
    price: number
    base: number
    discount: number
    endsAt: string | null
    plus: boolean
    plusPrice?: number | null
    /** The PS Plus tier whose catalog includes the game. */
    plusTier?: 'essential' | 'extra' | 'deluxe' | null
    /** The player's own tier includes it: they play it without paying. */
    mine?: boolean
    currency: string
    storeUrl: string | null
  } | null
}

export interface YearGoals {
  year: number
  target: number
  done: number
  platinumed: { game: Game; at: string; hours?: number }[]
  interests: Interest[]
}

export interface ServerStatus {
  id: string
  game: Game
  status: string
  checked_at: string
  date?: string
  note?: string
}

export interface AppStateData {
  /** Null while PSN has not answered for this player yet. */
  profile: ProfileSummary | null
  current: CurrentGame | null
  /** The chat's own game, when the player picked another one there; the game played stays in current. */
  chat?: CurrentGame | null
  tips: Tip[]
  unread: number
  ranking: RankingItem[]
  goals: YearGoals
  servers: ServerStatus[]
  /** False until the player first writes to Nexo; missing on an older server. */
  askedNexo?: boolean
  /** What Nexo wrote while the player was away and they have not seen: the floating Nexo calls
   * attention to it until its conversation is opened. Null or missing when nothing. */
  nexo?: NexoNews | null
}

export interface NexoNews {
  count: number
  latest: {
    /** The game's id, or null for the conversation without a game. */
    game: string | null
    /** The player's PSN list for the game; null when it is not in the library. */
    np: string | null
    name: string | null
    content: string
    created_at: string
  }
}

/** A game the chat's game switch lists: the player's own titles first (by their PSN list), then
 * catalog games outside the library (by their game id), to talk about one before buying it. */
export interface LibraryGame {
  np?: string
  game?: string
  name: string
  platform: string
  icon: string | null
  progress: number | null
  current: boolean
  /** False for a catalog game the player does not have. */
  owned?: boolean
}

/** A game picked from the catalog graph for being close to games the player has. */
/** An assistant connected through MCP, as the server stores it; 'other' is one the app does not
 * know by name. */
export type AssistantKey = 'claude' | 'chatgpt' | 'other'

export interface SimilarPick {
  game: Game
  platform: string
  difficulty: number
  hours: number
  playthroughs: number | null
  hasMissables: boolean
  hasDifficultyTrophy: boolean | null
  /** Sent only when the catalog knows it. */
  hasOnline?: boolean
  /** One to three names of the player's games that led to it. */
  because: string[]
  /** The names in `because` the player platinumed (missing in older stored data). */
  platinumed?: string[]
}

/** GET /api/recommendations/similar: games like the player's, short platinums and the same series. */
export interface SimilarRecs {
  items: SimilarPick[]
  quick: SimilarPick[]
  series: SimilarPick[]
  /** No library to compare with yet: nothing was searched. */
  reason?: 'no-library'
}

/** How a game relates to the one on screen; expansions, base games and the series come first. */
export type SimilarRelation = 'expansion' | 'base' | 'series' | 'similar'

/** GET /api/games/similar?game=… items. */
export interface SimilarGame {
  game: Game
  difficulty: number
  hours: number
  relation: SimilarRelation
}

/** Personal library progress follows the saved DLC preference; missing groups remain explicit. */
export interface OwnedLibrary {
  items: (LibraryGame & {
    np: string
    earned: number
    total: number
    platinum: boolean
    progressScope?: 'base' | 'all' | 'psn'
    cover?: string | null
    art?: string | null
  })[]
  total: number
  page: number
  size: number
}
