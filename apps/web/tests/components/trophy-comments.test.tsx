import { afterEach, expect, mock, test } from 'bun:test'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { SAMPLE_ME } from '../../src/app/app-state'
import { TrophyComments } from '../../src/components/trophy-comments'
import { mockApi, never, renderApp, reply } from '../support/web'

afterEach(() => mock.restore())

const LIST = '/api/trophy-comments?np=NPWR12345_00&trophy=3'
const ana = {
  id: 'c1',
  text: 'Vá pelo portão E4.',
  at: '2026-11-27T21:05:00Z',
  author: { onlineId: 'Ana', avatarUrl: null },
  mine: false,
  reported: false,
}
const on = { me: { ...SAMPLE_ME, trophyComments: true } }
const open = () => fireEvent.click(screen.getByRole('button', { name: /Dicas da comunidade/ }))

test('closed it asks for nothing; opened it lists the comments', async () => {
  const calls = mockApi({ [LIST]: { comments: [ana] } })
  renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, { value: on })
  expect(calls).toHaveLength(0)
  open()
  expect(await screen.findByText('Vá pelo portão E4.')).toBeTruthy()
  expect(screen.getByText('Ana')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Denunciar' })).toBeTruthy()
})

test('loading shows the skeleton', () => {
  mockApi({ [LIST]: never })
  const { container } = renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, { value: on })
  open()
  expect(container.querySelector('.trophy-comments-list[aria-busy] .sk')).toBeTruthy()
})

test('with none, it invites the first one', async () => {
  mockApi({ [LIST]: { comments: [] } })
  renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, { value: on })
  open()
  expect(await screen.findByText(/Ninguém comentou ainda/)).toBeTruthy()
})

test('a failed load says so and tries again', async () => {
  let first = true
  mockApi({
    [LIST]: () => {
      const r = first ? reply(500, {}) : reply(200, { comments: [ana] })
      first = false
      return r
    },
  })
  renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, { value: on })
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByText('Vá pelo portão E4.')).toBeTruthy()
})

test('posting sends the trimmed text and shows the new list', async () => {
  const mine = {
    ...ana,
    id: 'c2',
    text: 'Salve antes.',
    author: { onlineId: 'jogador', avatarUrl: null },
    mine: true,
  }
  const calls = mockApi({
    [LIST]: { comments: [] },
    'POST /api/trophy-comments': { comments: [mine] },
  })
  renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, { value: on })
  open()
  await screen.findByText(/Ninguém comentou ainda/)
  fireEvent.change(screen.getByLabelText('Seu comentário'), {
    target: { value: '  Salve antes.  ' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Publicar' }))
  expect(await screen.findByText('Salve antes.')).toBeTruthy()
  expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
    np: 'NPWR12345_00',
    trophy: 3,
    text: 'Salve antes.',
  })
  expect(screen.getByRole('button', { name: 'Apagar' })).toBeTruthy()
})

test('reporting and deleting each ask first; cancel or Escape does nothing', async () => {
  const mine = { ...ana, id: 'c2', text: 'Meu comentário.', mine: true }
  const calls = mockApi({
    [LIST]: { comments: [mine, ana] },
    'POST /api/trophy-comments/report': { ok: true },
    'POST /api/trophy-comments/delete': { ok: true },
  })
  renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, { value: on })
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Denunciar' }))
  const ask = screen.getByRole('alertdialog', { name: 'Denunciar este comentário?' })
  fireEvent.click(within(ask).getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Denunciar' }))
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(calls.some((c) => c.path.includes('/report'))).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Denunciar' }))
  fireEvent.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Denunciar' }),
  )
  const reported = await screen.findByRole('button', { name: 'Denunciado' })
  expect((reported as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Apagar' }))
  const del = screen.getByRole('alertdialog', { name: 'Apagar este comentário?' })
  fireEvent.click(within(del).getByRole('button', { name: 'Apagar' }))
  await waitFor(() => expect(screen.queryByText('Meu comentário.')).toBeNull())
})

test('the demo reads and cannot write; a visitor sees nothing', async () => {
  mockApi({ [LIST]: { comments: [ana] } })
  renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />, {
    value: { me: { ...SAMPLE_ME, trophyComments: true, demo: true } },
  })
  open()
  expect(await screen.findByText('Vá pelo portão E4.')).toBeTruthy()
  expect(screen.queryByLabelText('Seu comentário')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Denunciar' })).toBeNull()
  mock.restore()
  const { container } = renderApp(<TrophyComments np="NPWR12345_00" trophy={9} />, {
    value: { me: { ...SAMPLE_ME, trophyComments: true, visitor: true } },
  })
  expect(container.querySelector('.trophy-comments')).toBeNull()
})

test('turned off on the instance, the section is not there', () => {
  const calls = mockApi({ [LIST]: { comments: [ana] } })
  const { container } = renderApp(<TrophyComments np="NPWR12345_00" trophy={3} />)
  expect(container.querySelector('.trophy-comments')).toBeNull()
  expect(calls).toHaveLength(0)
})
