import { q } from '../db.ts'
import { userRef } from './user.ts'

/** A device that receives notices as Web Push: where to send and the keys that encrypt for it. */
export interface PushSubscription {
  endpoint: string
  p256dh: string
  auth: string
  /** A phone's browser or the app installed from it; unknown on devices saved before. */
  phone?: boolean
}

/** Saves a device for the user. The same endpoint signed in to another account moves to it. */
export async function savePushSubscription(user: string, sub: PushSubscription): Promise<void> {
  await q(
    // $auth is SurrealDB's own variable (the signed-in record), so the secret travels as $secret.
    `UPSERT push_subscription SET transport = 'webpush', user = $user, endpoint = $endpoint, p256dh = $p256dh, auth = $secret, phone = $phone
     WHERE transport = 'webpush' AND endpoint = $endpoint`,
    {
      user: userRef(user),
      endpoint: sub.endpoint,
      p256dh: sub.p256dh,
      secret: sub.auth,
      phone: sub.phone,
    },
  )
}

export async function pushSubscriptions(user: string): Promise<PushSubscription[]> {
  const rows =
    (await q<PushSubscription[]>(
      "SELECT endpoint, p256dh, auth, phone FROM push_subscription WHERE transport = 'webpush' AND user = $user",
      { user: userRef(user) },
    )) ?? []
  // A device saved before it said whether it is a phone comes without the field, not with a blank.
  return rows.map(({ phone, ...sub }) => (typeof phone === 'boolean' ? { ...sub, phone } : sub))
}

/**
 * Drops one device: its push service forgot it, or (with the user) the player turned push off there,
 * which only removes a device of their own.
 */
export async function deletePushSubscription(endpoint: string, user?: string): Promise<void> {
  if (user)
    await q(
      "DELETE push_subscription WHERE transport = 'webpush' AND endpoint = $endpoint AND user = $user",
      {
        endpoint,
        user: userRef(user),
      },
    )
  else
    await q("DELETE push_subscription WHERE transport = 'webpush' AND endpoint = $endpoint", {
      endpoint,
    })
}

export async function deletePushSubscriptions(user: string): Promise<void> {
  await q("DELETE push_subscription WHERE transport = 'webpush' AND user = $user", {
    user: userRef(user),
  })
}
