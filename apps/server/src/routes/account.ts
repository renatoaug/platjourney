import { isAccent } from '../../../../shared/accent.ts'
import { BUDDY_NAME_MAX, cleanBuddyName, isBuddy, withBuddyName } from '../../../../shared/buddy.ts'
import { isSkin } from '../../../../shared/skin.ts'
import { apnsEnabled } from '../apns.ts'
import {
  AuthError,
  changePassword,
  deleteAccount,
  newLinkCode,
  sessionCookie,
  sessionHash,
} from '../auth.ts'
import { forgetCommunity } from '../community.ts'
import { config } from '../config.ts'
import { isDemo } from '../demo.ts'
import { fcmEnabled } from '../fcm.ts'
import { forgetUser } from '../game-context.ts'
import { json, readBody } from '../http.ts'
import { defineMessages, isLocale, Language, translator } from '../i18n.ts'
import { library } from '../library.ts'
import { consentClient, decide } from '../oauth.ts'
import { profilePage } from '../profile.ts'
import { pushEnabled, pushTo } from '../push.ts'
import { deleteNativeDevice, saveNativeDevice } from '../repository/native-push.ts'
import { connectionsOf, deleteConnection } from '../repository/oauth.ts'
import { deletePushSubscription, savePushSubscription } from '../repository/push-subscription.ts'
import {
  setLinkCode,
  setTrophyVisibility,
  type User,
  updateUser,
  userByOnlineId,
} from '../repository/user.ts'
import { botUsername } from '../telegram.ts'
import { type Api, type ApiHandler, accountUser } from './api.ts'
import { forgetSummary } from './home.ts'

const messages = defineMessages({
  [Language.PtBR]: {
    fillPasswords: 'Preencha as senhas.',
    currentPasswordMismatch: 'A senha atual não confere.',
    invalidLocale: 'Idioma inválido.',
    pushTest: 'Tudo certo: os avisos do Nexo vão chegar aqui.',
  },
  [Language.En]: {
    fillPasswords: 'Fill in the passwords.',
    currentPasswordMismatch: "The current password doesn't match.",
    invalidLocale: 'Invalid language.',
    pushTest: "All set: Nexo's notices will arrive here.",
  },
})

const PLUS_TIERS = ['none', 'essential', 'extra', 'deluxe'] as const

// The choices picked from a fixed list (PS Plus tier, accent color, skin, buddy): each one sent
// must be one of its list. Returns the fields to save, or null when a choice is not on its list.
function listChoices(body: Record<string, unknown>): Partial<User> | null {
  const fields: Partial<User> = {}
  const { psPlus, accent, skin, buddy } = body
  if (psPlus !== undefined) {
    const tier = PLUS_TIERS.find((x) => x === psPlus)
    if (!tier) return null
    fields.ps_plus = tier
  }
  if (accent !== undefined) {
    if (!isAccent(accent)) return null
    fields.accent = accent
  }
  if (skin !== undefined) {
    if (!isSkin(skin)) return null
    fields.skin = skin
  }
  if (buddy !== undefined) {
    if (!isBuddy(buddy)) return null
    fields.buddy = buddy
  }
  return buddyNameChoice(body.buddyName, fields)
}

// The buddy's name, when sent: an empty one goes back to the buddy's own; a long one is refused.
function buddyNameChoice(value: unknown, fields: Partial<User>): Partial<User> | null {
  if (value === undefined) return fields
  const name = cleanBuddyName(value)
  if (name && name.length > BUDDY_NAME_MAX) return null
  return { ...fields, buddy_name: name }
}

// Any of the preferences, alone or together: DLC, Nexo's notices, Telegram notices, showing up in
// the community, the language,
// the PS Plus tier, the app's accent color, its skin and the buddy with its name.
async function savePreferences({ req, res, me, locale: language }: Api) {
  const t = translator(messages, language)
  const body = await readBody(req)
  const { includeDlcProgress, aiNotices, communityVisible, locale } = body
  const choices = listChoices(body)
  if (!choices) return json(res, 400, { error: 'invalid' })
  const fields: Partial<User> = { ...choices }
  if (typeof includeDlcProgress === 'boolean') fields.include_dlc_progress = includeDlcProgress
  if (typeof aiNotices === 'boolean') fields.ai_notices = aiNotices
  if (typeof communityVisible === 'boolean') fields.community_visible = communityVisible
  if (locale !== undefined) {
    if (!isLocale(locale))
      return json(res, 400, { error: 'invalid_locale', message: t('invalidLocale') })
    fields.locale = locale
  }
  if (!Object.keys(fields).length) return json(res, 400, { error: 'invalid' })
  await updateUser(me.id, fields)
  if (fields.community_visible !== undefined) forgetCommunity()
  return json(res, 200, { user: await accountUser({ ...me, ...fields }) })
}

async function saveTrophyVisibility({ req, res, me }: Api) {
  const { game, revealed, owner } = await readBody(req)
  if (owner !== me.id) return json(res, 409, { error: 'account_changed' })
  if (
    typeof game !== 'string' ||
    !/^game:[a-zA-Z0-9_-]{1,100}$/.test(game) ||
    typeof revealed !== 'boolean'
  )
    return json(res, 400, { error: 'invalid' })
  const revealedTrophyGames = await setTrophyVisibility(me.id, game, revealed)
  return json(res, 200, { revealedTrophyGames })
}

// A device turns push on: the browser's subscription, with the keys that encrypt for it.
async function savePush({ req, res, me }: Api) {
  if (!pushEnabled()) return json(res, 404, { error: 'push_off' })
  const { endpoint, keys, phone } = await readBody(req)
  const { p256dh, auth } = (keys ?? {}) as Record<string, unknown>
  if (
    typeof endpoint !== 'string' ||
    !endpoint.startsWith('https://') ||
    typeof p256dh !== 'string' ||
    typeof auth !== 'string'
  )
    return json(res, 400, { error: 'invalid' })
  await savePushSubscription(me.id, {
    endpoint,
    p256dh,
    auth,
    ...(typeof phone === 'boolean' ? { phone } : {}),
  })
  return json(res, 200, { ok: true })
}

async function dropPush({ req, res, me }: Api) {
  const { endpoint } = await readBody(req)
  if (typeof endpoint !== 'string') return json(res, 400, { error: 'invalid' })
  await deletePushSubscription(endpoint, me.id)
  return json(res, 200, { ok: true })
}

async function saveNativePush({ req, res, me }: Api) {
  const { installation, token, owner, platform } = await readBody(req)
  const android = platform === 'android'
  if (android ? !fcmEnabled() : !apnsEnabled()) return json(res, 404, { error: 'push_off' })
  if (
    owner !== me.id ||
    typeof installation !== 'string' ||
    !/^[a-f0-9]{64}$/.test(installation) ||
    typeof token !== 'string' ||
    (android
      ? !/^[A-Za-z0-9:_-]{32,4096}$/.test(token)
      : !/^[a-fA-F0-9]{32,512}$/.test(token) || token.length % 2)
  )
    return json(res, 400, { error: 'invalid' })
  await saveNativeDevice(
    me.id,
    sessionHash(req),
    android
      ? { transport: 'fcm', installation, token }
      : {
          transport: 'apns',
          installation,
          token: token.toLowerCase(),
          environment: config.apns.environment,
        },
  )
  return json(res, 200, { ok: true })
}

async function dropNativePush({ req, res, me }: Api) {
  const { installation, owner } = await readBody(req)
  if (owner !== me.id || typeof installation !== 'string' || !/^[a-f0-9]{64}$/.test(installation))
    return json(res, 400, { error: 'invalid' })
  await deleteNativeDevice(me.id, installation)
  return json(res, 200, { ok: true })
}

// A test notice to every device of the player, so they see it works.
async function testPush({ res, me, locale }: Api) {
  const t = translator(messages, locale)
  const sent = await pushTo(me, {
    title: me.buddy_name || 'Nexo',
    body: withBuddyName(t('pushTest'), me.buddy_name),
    url: '/history',
  })
  return json(res, 200, { sent })
}

async function savePassword({ req, res, me, locale }: Api) {
  const t = translator(messages, locale)
  const { current, next } = await readBody(req)
  if (typeof current !== 'string' || typeof next !== 'string')
    return json(res, 400, { error: 'invalid', message: t('fillPasswords') })
  try {
    await changePassword(req, me, current, next)
  } catch (e) {
    // A wrong current password must not look like an expired session to the page.
    if (e instanceof AuthError && e.code === 'wrong_password')
      return json(res, 400, {
        error: 'wrong_password',
        message: t('currentPasswordMismatch'),
      })
    throw e
  }
  return json(res, 200, { ok: true })
}

async function telegramLink({ res, me }: Api) {
  // Clicking twice (or in two tabs) must not invalidate a link still valid.
  const valid =
    me.telegram_link_code &&
    me.telegram_link_expires_at &&
    new Date(me.telegram_link_expires_at).getTime() > Date.now() + 60_000
  const code = valid ? (me.telegram_link_code as string) : newLinkCode()
  if (!valid) await setLinkCode(me.id, code)
  return json(res, 200, { url: `https://t.me/${await botUsername()}?start=${code}` })
}

// The consent page: which assistant asks, before the player allows it.
async function consentInfo({ res, url }: Api) {
  const client = await consentClient({
    clientId: url.searchParams.get('client_id') ?? '',
    redirectUri: url.searchParams.get('redirect_uri') ?? '',
  })
  if (!client) return json(res, 404, { error: 'unknown_client' })
  return json(res, 200, {
    name: client.name,
    redirectHost: new URL(url.searchParams.get('redirect_uri') ?? '').host,
  })
}

async function consent({ req, res, me }: Api) {
  const { clientId, redirectUri, challenge, state, allow: allowed } = await readBody(req)
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const redirect = await decide(
    me,
    {
      clientId: str(clientId),
      redirectUri: str(redirectUri),
      challenge: str(challenge),
      state: typeof state === 'string' ? state : null,
    },
    allowed === true,
  )
  if (!redirect) return json(res, 400, { error: 'invalid_request' })
  return json(res, 200, { redirect })
}

// The assistants the player connected. The demo account is shared, so its list stays empty.
async function connections({ res, me }: Api) {
  return json(res, 200, { connections: isDemo(me) ? [] : await connectionsOf(me.id) })
}

async function disconnect({ req, res, me }: Api) {
  const { id } = await readBody(req)
  if (
    typeof id !== 'string' ||
    !id.startsWith('oauth_token:') ||
    !(await deleteConnection(me.id, id))
  )
    return json(res, 404, { error: 'not found' })
  return json(res, 200, { connections: await connectionsOf(me.id) })
}

// The account and settings screens: preferences, password, push, Telegram and the connected assistants.
export const ACCOUNT_ROUTES: Record<string, ApiHandler> = {
  'GET /api/me': async ({ res, me }) => json(res, 200, { user: await accountUser(me) }),
  'POST /api/account/preferences': savePreferences,
  'POST /api/account/trophy-visibility': saveTrophyVisibility,
  // The page says it runs as the native app or the web app installed on a phone.
  'POST /api/account/seen': async ({ req, res, me }) => {
    const { where } = await readBody(req)
    if (where !== 'app' && where !== 'pwa') return json(res, 400, { error: 'invalid' })
    await updateUser(
      me.id,
      where === 'app' ? { app_seen_at: new Date() } : { pwa_seen_at: new Date() },
    )
    return json(res, 200, { ok: true })
  },
  'POST /api/account/onboarded': async ({ res, me }) => {
    await updateUser(me.id, { onboarded_at: new Date() })
    return json(res, 200, { ok: true })
  },
  'POST /api/account/password': savePassword,
  'DELETE /api/account': async ({ req, res, me }) => {
    const { onlineId } = await readBody(req)
    await deleteAccount(me, typeof onlineId === 'string' ? onlineId : '')
    forgetUser(me.id)
    forgetSummary(me.id)
    return json(res, 200, { ok: true }, { 'set-cookie': sessionCookie(null) })
  },
  // ?user=<id>: another player's profile, only of someone who shows up in the community.
  'GET /api/profile': async ({ res, url, me, titles }) => {
    // ?user=<PSN name>: the public version, even of one's own profile: what the others see,
    // without the account.
    const other = url.searchParams.get('user')
    if (other) {
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(other)) return json(res, 400, { error: 'invalid' })
      const self = other.toLowerCase() === (me.psn_online_id ?? '').toLowerCase()
      const player = self ? me : await userByOnlineId(other)
      if (!player || (!self && (isDemo(player) || player.community_visible === false)))
        return json(res, 404, { error: 'not_found' })
      return json(res, 200, await profilePage(await library(player.psn_account_id), player))
    }
    return json(res, 200, {
      ...(await profilePage(await titles(), me)),
      user: await accountUser(me),
    })
  },
  'GET /api/oauth/client': consentInfo,
  'POST /api/oauth/authorize': consent,
  'GET /api/connections': connections,
  'DELETE /api/connections': disconnect,
  'POST /api/push/native': saveNativePush,
  'DELETE /api/push/native': dropNativePush,
  'POST /api/push/subscription': savePush,
  'DELETE /api/push/subscription': dropPush,
  'POST /api/push/test': testPush,
  'POST /api/telegram/link': telegramLink,
  'DELETE /api/telegram/link': async ({ res, me }) => {
    await updateUser(me.id, { telegram_chat_id: null, telegram_link_code: null })
    return json(res, 200, { ok: true })
  },
}
