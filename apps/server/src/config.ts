import pkg from '../../../package.json' with { type: 'json' }

// The platform's version, set by each release in the root package.json.
export const version = pkg.version

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing env var ${name}`)
  return value
}

export const config = {
  psnNpsso: required('PSN_NPSSO'),
  telegramToken: required('TELEGRAM_BOT_TOKEN'),
  pollMinutes: Number(process.env.POLL_MINUTES ?? 15),
  // A play session is considered over after this long without a new trophy.
  port: Number(process.env.PORT ?? 3000),
  // The address players open the app at (https://app.example.com), for links that leave it, like
  // a shared card's. Empty: the address each request came in on.
  appUrl: (process.env.APP_URL ?? '').replace(/\/+$/, '') || null,
  // Model work the app starts on its own, without a player asking. Both default on;
  // set to 0 so the instance only spends when a player uses Nexo, a plan or
  // recommendations.
  automatic: {
    // Researching a missing guide, finding pages for the deep guide and checking online
    // servers, all with web search. Off: guides come only from the database, and a game
    // without one is listed in guide_request.
    research: process.env.AI_RESEARCH !== '0',
    // Nexo's messages when a game starts and trophies unlock. Off: a plain notice without
    // the model.
    notices: process.env.AI_NOTICES !== '0',
  },
  auth: {
    sessionDays: Number(process.env.SESSION_DAYS ?? 30),
    verificationMinutes: 30,
    // Send the session cookie only over HTTPS. Turn on anywhere but localhost.
    secureCookie: process.env.COOKIE_SECURE === '1',
    // Local development only: accept a PSN id without the "About me" code.
    skipVerification: process.env.AUTH_SKIP_VERIFICATION === '1',
  },
  // Where accounts are used from, to find one person behind many accounts. Off without
  // ACCESS_HASH_SECRET; only an HMAC of the IP address is stored. TRUST_PROXY=1 reads the address
  // from X-Forwarded-For, which only a reverse proxy in front of the instance may set.
  access: {
    secret: process.env.ACCESS_HASH_SECRET || null,
    trustProxy: process.env.TRUST_PROXY === '1',
    keepDays: Number(process.env.ACCESS_KEEP_DAYS ?? 180),
  },
  // Requests per minute one address may send to the API, all routes together, so a script cannot
  // wear the instance down with requests that cost no credits. Off when unset or 0.
  api: {
    perMinute: Math.max(0, Number(process.env.API_RATE_LIMIT) || 0),
  },
  // Assistants connected through MCP (/mcp): how long their tokens last, and the tool calls one
  // connection may make a minute (0 for no limit).
  mcp: {
    accessMinutes: 60,
    refreshDays: Number(process.env.MCP_REFRESH_DAYS ?? 14),
    perMinute: Math.max(0, Number(process.env.MCP_RATE_LIMIT ?? 60) || 0),
    // The interactive views for assistants (MCP Apps): off until a host has been tested end to end.
    apps: process.env.MCP_APPS === '1',
  },
  // Where the settings send a player to rate the store apps and which address they share; a link
  // left empty hides its row.
  appLinks: {
    android: process.env.APP_STORE_ANDROID_URL || null,
    ios: process.env.APP_STORE_IOS_URL || null,
    share: process.env.APP_SHARE_URL || null,
  },
  // Notices as push to the browser and the installed web app (Web Push). Off without both VAPID
  // keys; `bun run --cwd apps/server push:keys` makes a pair. The contact goes to the push services
  // with every message, so they can reach whoever runs the instance.
  push: {
    publicKey: process.env.PUSH_VAPID_PUBLIC_KEY || null,
    privateKey: process.env.PUSH_VAPID_PRIVATE_KEY || null,
    contact: process.env.PUSH_CONTACT || 'mailto:admin@localhost',
  },
  // APNs is off until an operator supplies an existing key; no credentials are generated here.
  apns: {
    keyId: process.env.APNS_KEY_ID || '',
    teamId: process.env.APNS_TEAM_ID || '',
    privateKey: (process.env.APNS_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    topic: process.env.APNS_TOPIC || 'com.platjourney.app',
    environment:
      process.env.APNS_ENVIRONMENT === 'sandbox' ? ('sandbox' as const) : ('production' as const),
  },
  // FCM (the Android app) is off until an operator supplies a Firebase service account: the JSON
  // file Firebase gives, in one line. Only its project, client email and private key are read.
  fcm: (() => {
    try {
      const raw = JSON.parse(process.env.FCM_SERVICE_ACCOUNT || '{}')
      return {
        projectId: String(raw.project_id || ''),
        clientEmail: String(raw.client_email || ''),
        privateKey: String(raw.private_key || ''),
      }
    } catch {
      return { projectId: '', clientEmail: '', privateKey: '' }
    }
  })(),
  // The longest chat message passed to the model, on the web and on Telegram (the web app
  // stops typing at the same length).
  chat: { maxChars: 1000 },
  // The AI service (services/ai): every model call goes through it.
  ai: {
    url: process.env.AI_URL ?? 'http://127.0.0.1:8100',
    token: required('AI_TOKEN'),
  },
  surreal: {
    url: process.env.SURREAL_URL ?? 'http://localhost:8000/rpc',
    user: process.env.SURREAL_USER ?? 'root',
    pass: required('SURREAL_PASS'),
    namespace: process.env.SURREAL_NS ?? 'platjourney',
    database: process.env.SURREAL_DB ?? 'main',
  },
  igdb: {
    clientId: required('IGDB_CLIENT_ID'),
    clientSecret: required('IGDB_CLIENT_SECRET'),
  },
  // Where the games' interactive maps are: one folder per catalog id with map.json and its tiles
  // (tiles/{z}/{x}/{y}.webp). Empty: no game has a map.
  mapsDir: process.env.MAP_DATA_DIR || null,
  // Or the address the maps are published at (https://maps.example.com, the same layout): map.json
  // is read from there and the tiles load straight from it. Takes the place of MAP_DATA_DIR.
  mapsUrl: (process.env.MAP_BASE_URL ?? '').replace(/\/+$/, '') || null,
  // Players' comments under a trophy. Off unless set to 1: the section is hidden and the API
  // turns them away, so they open only once moderation is in place.
  trophyComments: process.env.TROPHY_COMMENTS === '1',
}
