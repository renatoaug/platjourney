/** What players wrote under a trophy for the ones who come after: tips, other routes, corrections,
 * kept apart from the guide's own tip. Closed until the player opens it; then it loads, lists the
 * newest first, and lets a signed-in player write one, delete theirs or report someone else's. */
import { type FormEvent, useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../app/app-state'
import { defineMessages, Language, useMessages } from '../i18n/i18n'
import { ApiError, api } from '../lib/api'
import { fmtDate } from '../lib/format'
import { Icon } from '../ui/icon'
import { repeat, Sk } from '../ui/skeleton'
import { EmptyState, ErrorState } from '../ui/states'
import { toast } from '../ui/toast'
import './trophy-comments.css'

const MAX_TEXT = 500

const messages = defineMessages({
  [Language.PtBR]: {
    open: 'Dicas da comunidade',
    close: 'Fechar dicas da comunidade',
    lead: 'Dicas de outros jogadores.',
    empty: 'Ninguém comentou ainda. Conte o que funcionou para você.',
    failed: 'Não deu para carregar os comentários.',
    retry: 'Tentar de novo',
    label: 'Seu comentário',
    placeholder: 'Uma dica, outra rota ou uma correção. Avise antes de um spoiler.',
    count: '{count}/{max}',
    post: 'Publicar',
    posting: 'Publicando…',
    demo: 'Na demonstração dá para ler, não para comentar.',
    remove: 'Apagar',
    report: 'Denunciar',
    confirmRemove: 'Apagar este comentário?',
    confirmRemoveNote: 'Ele sai da lista para todo mundo.',
    confirmReport: 'Denunciar este comentário?',
    confirmReportNote: 'Nossa equipe vai dar uma olhada nele.',
    cancel: 'Cancelar',
    reported: 'Denunciado',
    removed: 'Comentário apagado.',
    reportedToast: 'Valeu! Nossa equipe vai dar uma olhada.',
    postFailed: 'Não deu para publicar agora. Tente de novo.',
    limit: 'Você já comentou bastante hoje. Tente de novo amanhã.',
    actionFailed: 'Não deu certo agora. Tente de novo.',
  },
  [Language.En]: {
    open: 'Community tips',
    close: 'Close community tips',
    lead: 'Tips from other players.',
    empty: 'Nobody has commented yet. Tell what worked for you.',
    failed: "Couldn't load the comments.",
    retry: 'Try again',
    label: 'Your comment',
    placeholder: 'A tip, another route or a correction. Warn before a spoiler.',
    count: '{count}/{max}',
    post: 'Post',
    posting: 'Posting…',
    demo: 'The demo can read them, not comment.',
    remove: 'Delete',
    report: 'Report',
    confirmRemove: 'Delete this comment?',
    confirmRemoveNote: 'It leaves the list for everyone.',
    confirmReport: 'Report this comment?',
    confirmReportNote: 'Our team will take a look at it.',
    cancel: 'Cancel',
    reported: 'Reported',
    removed: 'Comment deleted.',
    reportedToast: 'Thanks! Our team will take a look.',
    postFailed: "Couldn't post it now. Try again.",
    limit: "You've commented plenty today. Try again tomorrow.",
    actionFailed: "That didn't work now. Try again.",
  },
})

/** The question before a delete or a report: a quiet bar over the bottom of the screen, like the
 * notices one, with the screen dimmed behind it. Escape or a tap outside cancels. */
function ConfirmBar({
  comment,
  onConfirm,
  onCancel,
}: {
  comment: TrophyCommentItem
  onConfirm: () => void
  onCancel: () => void
}) {
  const t = useMessages(messages)
  const cancel = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  useEffect(() => {
    cancel.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCancel])
  const remove = comment.mine
  // On the body: a journey step that moves or clips would take a fixed bar with it.
  return createPortal(
    <>
      <button
        type="button"
        className="comment-confirm-scrim"
        aria-label={t('cancel')}
        tabIndex={-1}
        onClick={onCancel}
      />
      <section
        className="comment-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <span className={`comment-confirm-icon${remove ? ' remove' : ''}`} aria-hidden="true">
          <Icon name={remove ? 'trash' : 'warning'} />
        </span>
        <span className="comment-confirm-copy">
          <b id={titleId}>{t(remove ? 'confirmRemove' : 'confirmReport')}</b>
          <small>{t(remove ? 'confirmRemoveNote' : 'confirmReportNote')}</small>
        </span>
        <span className="comment-confirm-actions">
          <button ref={cancel} type="button" className="ghost sm" onClick={onCancel}>
            {t('cancel')}
          </button>
          <button type="button" className="sm danger" onClick={onConfirm}>
            {t(remove ? 'remove' : 'report')}
          </button>
        </span>
      </section>
    </>,
    document.body,
  )
}

export interface TrophyCommentItem {
  id: string
  text: string
  at: string
  author: { onlineId: string; avatarUrl: string | null }
  mine: boolean
  reported: boolean
}

export type CommentsLoad =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; comments: TrophyCommentItem[] }

/** The comments of one trophy and the box to write one: no requests here, so its stories need no
 * network. */
export function TrophyCommentsView({
  load,
  canWrite,
  onRetry,
  onPost,
  onRemove,
  onReport,
}: {
  load: CommentsLoad
  canWrite: boolean
  onRetry: () => void
  onPost: (text: string) => Promise<boolean>
  onRemove: (id: string) => void
  onReport: (id: string) => void
}) {
  const t = useMessages(messages)
  const id = useId()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  // The comment whose delete or report is waiting for a yes.
  const [asking, setAsking] = useState<TrophyCommentItem | null>(null)
  const closeAsk = useCallback(() => setAsking(null), [])
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !text.trim()) return
    setBusy(true)
    if (await onPost(text.trim())) setText('')
    setBusy(false)
  }
  return (
    <div className="trophy-comments-body">
      <p className="trophy-comments-lead">{t('lead')}</p>
      {load.kind === 'loading' && (
        <ul className="trophy-comments-list" aria-busy="true">
          {repeat(2, () => (
            <li className="trophy-comment">
              <Sk w={28} h={28} style={{ borderRadius: '50%' }} />
              <div className="trophy-comment-body">
                <Sk w="35%" h={11} />
                <Sk w="90%" h={11} style={{ marginTop: 8 }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {load.kind === 'error' && (
        <ErrorState>
          {t('failed')}{' '}
          <button type="button" className="ghost sm" onClick={onRetry}>
            {t('retry')}
          </button>
        </ErrorState>
      )}
      {load.kind === 'ready' &&
        (load.comments.length ? (
          <ul className="trophy-comments-list">
            {load.comments.map((c) => (
              <li key={c.id} className="trophy-comment">
                {c.author.avatarUrl ? (
                  <img className="trophy-comment-avatar" src={c.author.avatarUrl} alt="" />
                ) : (
                  <span className="trophy-comment-avatar" aria-hidden="true">
                    {c.author.onlineId.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="trophy-comment-body">
                  <div className="trophy-comment-head">
                    <b>{c.author.onlineId}</b>
                    <span>{fmtDate(c.at)}</span>
                    {canWrite && (
                      <button
                        type="button"
                        className="trophy-comment-action"
                        disabled={!c.mine && c.reported}
                        onClick={() => setAsking(c)}
                      >
                        {c.mine ? t('remove') : c.reported ? t('reported') : t('report')}
                      </button>
                    )}
                  </div>
                  <p className="trophy-comment-text">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{t('empty')}</EmptyState>
        ))}
      {canWrite ? (
        <form className="trophy-comments-form" onSubmit={submit}>
          <label htmlFor={id} className="sr-only">
            {t('label')}
          </label>
          <textarea
            id={id}
            rows={2}
            maxLength={MAX_TEXT}
            placeholder={t('placeholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="trophy-comments-form-foot">
            <small>{t('count', { count: text.length, max: MAX_TEXT })}</small>
            <button type="submit" className="sm" disabled={busy || !text.trim()}>
              {busy ? t('posting') : t('post')}
            </button>
          </div>
        </form>
      ) : (
        <p className="trophy-comments-lead">{t('demo')}</p>
      )}
      {asking && (
        <ConfirmBar
          comment={asking}
          onCancel={closeAsk}
          onConfirm={() => {
            setAsking(null)
            if (asking.mine) onRemove(asking.id)
            else onReport(asking.id)
          }}
        />
      )}
    </div>
  )
}

/** Under a trophy's tip: closed, a line to open the community's comments; open, the comments. Only
 * for a signed-in player (a visitor sees none), and only where the instance has them turned on. */
export function TrophyComments({ np, trophy }: { np: string; trophy: number }) {
  const t = useMessages(messages)
  const { me } = useApp()
  const [open, setOpen] = useState(false)
  const [load, setLoad] = useState<CommentsLoad>({ kind: 'loading' })
  const query = `np=${encodeURIComponent(np)}&trophy=${trophy}`

  const fetchComments = useCallback(() => {
    setLoad({ kind: 'loading' })
    api<{ comments: TrophyCommentItem[] }>(`/api/trophy-comments?${query}`)
      .then((r) => setLoad({ kind: 'ready', comments: r.comments }))
      .catch(() => setLoad({ kind: 'error' }))
  }, [query])

  useEffect(() => {
    if (open) fetchComments()
  }, [open, fetchComments])

  if (!me || me.visitor || !me.trophyComments) return null
  const failed = (error: unknown, fallback: string) => {
    if (!(error instanceof ApiError && error.handled)) toast(fallback)
  }
  const onPost = async (text: string) => {
    try {
      const r = await api<{ comments: TrophyCommentItem[] }>('/api/trophy-comments', {
        np,
        trophy,
        text,
      })
      setLoad({ kind: 'ready', comments: r.comments })
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) toast(t('limit'))
      else failed(error, t('postFailed'))
      return false
    }
  }
  const onRemove = async (id: string) => {
    try {
      await api('/api/trophy-comments/delete', { id })
      setLoad((l) =>
        l.kind === 'ready' ? { ...l, comments: l.comments.filter((c) => c.id !== id) } : l,
      )
      toast(t('removed'), 'success')
    } catch (error) {
      failed(error, t('actionFailed'))
    }
  }
  const onReport = async (id: string) => {
    try {
      await api('/api/trophy-comments/report', { id })
      setLoad((l) =>
        l.kind === 'ready'
          ? { ...l, comments: l.comments.map((c) => (c.id === id ? { ...c, reported: true } : c)) }
          : l,
      )
      toast(t('reportedToast'), 'success')
    } catch (error) {
      failed(error, t('actionFailed'))
    }
  }

  return (
    <section className={`trophy-comments${open ? ' open' : ''}`}>
      <button
        type="button"
        className="trophy-comments-toggle"
        aria-expanded={open}
        aria-label={open ? t('close') : undefined}
        onClick={() => setOpen(!open)}
      >
        <Icon name="users" />
        {t('open')}
        <Icon name={open ? 'chevron-up' : 'chevron-down'} />
      </button>
      {open && (
        <TrophyCommentsView
          load={load}
          canWrite={!me.demo}
          onRetry={fetchComments}
          onPost={onPost}
          onRemove={onRemove}
          onReport={onReport}
        />
      )}
    </section>
  )
}
