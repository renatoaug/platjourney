import { plain, q, rid } from '../db.ts'
import { userRef } from './user.ts'

/** A comment as a reader sees it: who wrote it, when, and what they can do with it. */
export interface TrophyComment {
  id: string
  text: string
  at: string
  author: { onlineId: string; avatarUrl: string | null }
  mine: boolean
  reported: boolean
}

export const MAX_TEXT = 500
// How many comments a player can write in a day, so a stuck button or a script does not flood a
// trophy.
export const DAILY_LIMIT = 10
// Reports from this many players take a comment out of sight until the team looks at it.
const HIDE_AT = 3
// How many comments a trophy shows, newest first.
const SHOWN = 50

const commentRef = (id: string) => rid('trophy_comment', id.replace(/^trophy_comment:/, ''))

/** The visible comments on one trophy, newest first. */
export async function trophyComments(
  me: string,
  np: string,
  trophy: number,
): Promise<TrophyComment[]> {
  const rows = plain(
    await q<
      {
        id: string
        text: string
        at: string
        online_id?: string
        avatar_url?: string
        mine: boolean
        reported: boolean
      }[]
    >(
      `SELECT id, text, created_at AS at, user.psn_online_id AS online_id, user.avatar_url AS avatar_url,
         user = $me AS mine,
         count(SELECT id FROM trophy_comment_report WHERE comment = $parent.id AND user = $me) > 0 AS reported
       FROM trophy_comment
       WHERE np_communication_id = $np AND trophy_id = $trophy AND hidden = false
       ORDER BY at DESC LIMIT $shown`,
      { me: userRef(me), np, trophy, shown: SHOWN },
    ),
  )
  return rows.map((r) => ({
    id: String(r.id).replace(/^trophy_comment:/, ''),
    text: r.text,
    at: String(r.at),
    author: { onlineId: r.online_id ?? '', avatarUrl: r.avatar_url ?? null },
    mine: r.mine,
    reported: r.reported,
  }))
}

/** How many comments the player wrote in the last day. */
export async function commentsToday(me: string): Promise<number> {
  return (
    (await q<number>(
      'RETURN count(SELECT id FROM trophy_comment WHERE user = $me AND created_at > time::now() - 1d)',
      { me: userRef(me) },
    )) ?? 0
  )
}

export async function addTrophyComment(
  me: string,
  np: string,
  trophy: number,
  text: string,
): Promise<void> {
  await q(
    'CREATE trophy_comment SET user = $me, np_communication_id = $np, trophy_id = $trophy, text = $text',
    { me: userRef(me), np, trophy, text },
  )
}

/** Deletes a comment the player wrote, with its reports; someone else's is left alone. */
export async function deleteTrophyComment(me: string, id: string): Promise<void> {
  const comment = commentRef(id)
  await q(
    `IF (SELECT VALUE user FROM ONLY $comment) = $me {
       DELETE trophy_comment_report WHERE comment = $comment;
       DELETE $comment;
     }`,
    { comment, me: userRef(me) },
  )
}

/** A player reports someone else's comment, once; enough reports hide it until the team looks. */
export async function reportTrophyComment(me: string, id: string): Promise<void> {
  const comment = commentRef(id)
  await q(
    `IF (SELECT VALUE user FROM ONLY $comment) NOT IN [NONE, $me] {
       INSERT IGNORE INTO trophy_comment_report { comment: $comment, user: $me };
       IF count(SELECT id FROM trophy_comment_report WHERE comment = $comment) >= $hideAt {
         UPDATE $comment SET hidden = true, hidden_by = 'reports' WHERE hidden = false;
       };
     }`,
    { comment, me: userRef(me), hideAt: HIDE_AT },
  )
}
