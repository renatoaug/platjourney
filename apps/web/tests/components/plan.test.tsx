import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MockAppState } from '../../src/app/app-state'
import { Plan, PlanCard, type PlanProps, type SessionPlan } from '../../src/components/plan'
import { progressPlan, samplePlan } from '../../src/components/plan.stories'
import { setLocale } from '../../src/i18n/i18n'
import { ToastHost } from '../../src/ui/toast'

const noop = () => {}
const show = (props: Partial<PlanProps>) =>
  render(
    <Plan
      plan={samplePlan}
      minutes={120}
      onMinutes={noop}
      onGo={noop}
      onCancel={noop}
      onNew={noop}
      onDiscard={noop}
      {...props}
    />,
  )

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => mock.restore())

describe('Plan', () => {
  test('an active plan shows the route, the step to play now and the warnings', () => {
    show({})
    expect(screen.getByText('Siga na ordem · 1 de 4')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('25')
    expect(screen.getByText(/1 aviso para esta sessão/)).toBeTruthy()
    expect(screen.getByText('Feito')).toBeTruthy()
    // The step to play now is on the track and open under it.
    expect(screen.getAllByText('Agora')).toHaveLength(2)
    // The track names each stop shortly: its number, or free when it fits any time.
    expect(screen.getByText('Passo 3')).toBeTruthy()
    expect(screen.getByText('Livre')).toBeTruthy()
    expect(screen.getByText('Macete')).toBeTruthy()
    // The session's end opens from the end of the track.
    fireEvent.click(screen.getByRole('button', { name: /Fim da sessão/ }))
    expect(screen.getByText(/Sobrou tempo\? Cace orelhas/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Refazer roteiro/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Encerrar sessão/ })).toBeTruthy()
  })

  test('extras for spare time are tagged, and the heading and the bar count what the session is for', () => {
    show({
      plan: {
        ...samplePlan,
        coreCount: 2,
        coreDone: 1,
        steps: samplePlan.steps.map((s, i) => (i >= 2 ? { ...s, core: false } : s)),
      },
    })
    expect(screen.getByText('Siga na ordem · 1 de 2')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
    expect(screen.getAllByText('Bônus')).toHaveLength(2)
    expect(document.querySelectorAll('.route-stop.bonus')).toHaveLength(2)
    // What the session promises is said in words, and an open extra says it does not count.
    expect(screen.getByText('Meta desta sessão: 2 troféus')).toBeTruthy()
    expect(screen.getByText('+2 de bônus, se sobrar tempo')).toBeTruthy()
    expect(document.querySelectorAll('.mission-segs i.bonus')).toHaveLength(2)
    expect(screen.queryByText(/Não conta para cumprir o roteiro/)).toBeNull()
    fireEvent.click(document.querySelector('.route-stop.bonus button') as HTMLElement)
    expect(screen.getByText(/Não conta para cumprir o roteiro/)).toBeTruthy()
  })

  test('a goal longer than the session is said as progress, not as a trophy that will pop', () => {
    show({
      plan: {
        ...samplePlan,
        steps: samplePlan.steps.map((s, i) => (i === 1 ? { ...s, partial: true } : s)),
      },
    })
    expect(screen.getByText('Meta desta sessão: avançar neste troféu')).toBeTruthy()
    expect(screen.getByText(/A meta de hoje é avançar nele/)).toBeTruthy()
  })

  test('a finished plan offers a new route and to dismiss it', () => {
    show({
      plan: {
        ...samplePlan,
        status: 'done',
        doneCount: 4,
        nextIndex: -1,
        ifTimeLeft: null,
        warnings: ['Um.', 'Dois.'],
        steps: samplePlan.steps.map((s) => ({ ...s, done: true })),
      },
    })
    expect(screen.getByText('Roteiro cumprido.')).toBeTruthy()
    expect(screen.getByText(/2 avisos para esta sessão/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Montar novo roteiro/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Dispensar/ })).toBeTruthy()
  })

  test('an expired plan says how far it got', () => {
    show({ plan: { ...samplePlan, status: 'expired', warnings: [] } })
    expect(screen.getByText('Sessão encerrada: 1 de 4 troféus.')).toBeTruthy()
    expect(screen.queryByText(/aviso/)).toBeNull()
  })

  test('a plan not played yet says it waits for the session, with the day', () => {
    const at = (h: number) => new Date(Date.now() + h * 3_600_000)
    const tomorrow = at(24)
    tomorrow.setHours(15, 53)
    const clock = () => document.querySelector('.mission-clock')?.textContent
    const { unmount } = show({
      plan: { ...samplePlan, started: false, expiresAt: tomorrow.toISOString() },
    })
    expect(clock()).toContain('2h · espera sua sessão até amanhã, 15:53')
    unmount()
    const today = new Date()
    today.setHours(23, 59)
    show({ plan: { ...samplePlan, started: true, expiresAt: today.toISOString() } })
    expect(clock()).toContain('2h · vale até 23:59')
  })

  test('a plan an assistant made says so in the band', () => {
    const { rerender } = show({ plan: { ...samplePlan, status: 'expired', assistant: 'claude' } })
    expect(document.querySelector('.mission-clock')?.textContent).toContain('feito no Claude')
    rerender(
      <Plan
        plan={{ ...samplePlan, status: 'expired', assistant: 'other' }}
        minutes={120}
        onMinutes={noop}
        onGo={noop}
        onCancel={noop}
        onNew={noop}
        onDiscard={noop}
      />,
    )
    expect(document.querySelector('.mission-clock')?.textContent).toContain('feito num assistente')
  })

  test('a plan without steps is at zero', () => {
    show({ plan: { ...samplePlan, steps: [], doneCount: 0 } })
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
  })

  test('without a plan it invites to pick a time', () => {
    const onMinutes = mock()
    const onGo = mock()
    show({ plan: null, onMinutes, onGo })
    expect(screen.getByText('Vai jogar agora? Eu monto o caminho.')).toBeTruthy()
    expect(screen.getByRole('button', { name: '2 horas' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: '30 min' }))
    expect(onMinutes).toHaveBeenCalledWith(30)
    fireEvent.click(screen.getByRole('button', { name: /Montar roteiro/ }))
    expect(onGo).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull()
  })

  test('picking a new route can go back to the current one', () => {
    const onCancel = mock()
    show({ picking: true, onCancel })
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalled()
  })

  test('a progress session reads as progress, never as nothing pops, and offers the longer route', () => {
    const onLonger = mock()
    const { unmount } = show({ plan: progressPlan, onLonger })
    expect(screen.getByText('Sessão de progresso')).toBeTruthy()
    expect(screen.getByText('Meta desta sessão: avançar neste troféu')).toBeTruthy()
    expect(screen.queryByText(/nada sai/)).toBeNull()
    expect(
      screen.getByText('Para um troféu sair com segurança daqui, a sessão precisa de 2h.'),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Montar de 2h' }))
    expect(onLonger).toHaveBeenCalledWith(120)
    unmount()
    // Once over, or without the time that would do (loaded later), no longer route is offered.
    const { unmount: gone } = show({ plan: { ...progressPlan, fitsIn: undefined }, onLonger })
    expect(screen.queryByRole('button', { name: 'Montar de 2h' })).toBeNull()
    gone()
    show({ plan: { ...progressPlan, status: 'expired', nextIndex: -1 }, onLonger })
    expect(screen.getByText('Sessão de progresso encerrada.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Montar de 2h' })).toBeNull()
  })

  test('building and loading show the skeleton', () => {
    const { unmount } = show({ plan: null, busy: true, minutes: 60 })
    expect(screen.getByText('Montando o roteiro de 1h…')).toBeTruthy()
    unmount()
    show({ plan: undefined })
    expect(screen.getByRole('region', { name: 'Roteiro da sessão' }).className).toContain(
      'plan-loading',
    )
  })
})

describe('PlanCard', () => {
  const card = () =>
    render(
      <MockAppState>
        <PlanCard />
        <ToastHost />
      </MockAppState>,
    )

  test('loads the current plan', async () => {
    spyOn(globalThis, 'fetch').mockResolvedValue(json({ plan: samplePlan }))
    card()
    expect(await screen.findByText('Siga na ordem · 1 de 4')).toBeTruthy()
  })

  test('a failed load exposes the failure instead of inviting a replacement', async () => {
    spyOn(globalThis, 'fetch').mockResolvedValue(json({}, 500))
    card()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText('Vai jogar agora? Eu monto o caminho.')).toBeNull()
  })

  test('builds a route for the time picked', async () => {
    let finish: (r: Response) => void = () => {}
    const built: SessionPlan = { ...samplePlan, minutes: 60 }
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(((
      _url: string,
      init?: RequestInit,
    ) =>
      init?.method === 'POST'
        ? new Promise<Response>((resolve) => {
            finish = resolve
          })
        : Promise.resolve(json({ plan: null }))) as typeof fetch)
    card()
    await screen.findByText('Vai jogar agora? Eu monto o caminho.')
    fireEvent.click(screen.getByRole('button', { name: '1 hora' }))
    fireEvent.click(screen.getByRole('button', { name: /Montar roteiro/ }))
    expect(screen.getByText('Montando o roteiro de 1h…')).toBeTruthy()
    const post = fetchSpy.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ minutes: 60 })
    await act(async () => finish(json({ plan: built })))
    expect(await screen.findByText('Roteiro de 1h pronto')).toBeTruthy()
    expect(screen.getByText('Siga na ordem · 1 de 4')).toBeTruthy()
  })

  test('when nothing fits the time picked, it says so and builds with the time that would', async () => {
    const posts: unknown[] = []
    spyOn(globalThis, 'fetch').mockImplementation(((_url: string, init?: RequestInit) => {
      if (init?.method !== 'POST') return Promise.resolve(json({ plan: null }))
      posts.push(JSON.parse(String(init.body)))
      return Promise.resolve(
        posts.length === 1
          ? json({ error: 'nothing_fits', fitsIn: 120 }, 422)
          : json({ plan: { ...samplePlan, minutes: 120 } }),
      )
    }) as typeof fetch)
    card()
    await screen.findByText('Vai jogar agora? Eu monto o caminho.')
    fireEvent.click(screen.getByRole('button', { name: '30 min' }))
    fireEvent.click(screen.getByRole('button', { name: /Montar roteiro/ }))
    expect(
      await screen.findByText('Em 30 min, nada sai com segurança de onde você está.'),
    ).toBeTruthy()
    // Not a failure: no error toast.
    expect(screen.queryByText('Não conseguimos montar o roteiro. Tenta de novo.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Montar de 2h' }))
    expect(await screen.findByText('Roteiro de 2h pronto')).toBeTruthy()
    expect(posts).toEqual([{ minutes: 30 }, { minutes: 120 }])
  })

  test('a progress session keeps its longer route through refreshes and builds it', async () => {
    const posts: unknown[] = []
    const { fitsIn: _, ...stored } = progressPlan
    let refresh = false
    spyOn(globalThis, 'fetch').mockImplementation(((_url: string, init?: RequestInit) => {
      if (init?.method !== 'POST') return Promise.resolve(json({ plan: refresh ? stored : null }))
      posts.push(JSON.parse(String(init.body)))
      return Promise.resolve(
        json({ plan: posts.length === 1 ? progressPlan : { ...samplePlan, minutes: 120 } }),
      )
    }) as typeof fetch)
    const { rerender } = card()
    await screen.findByText('Vai jogar agora? Eu monto o caminho.')
    fireEvent.click(screen.getByRole('button', { name: '30 min' }))
    fireEvent.click(screen.getByRole('button', { name: /Montar roteiro/ }))
    expect(await screen.findByText('Sessão de progresso')).toBeTruthy()
    // A sync reloads the plan without the time that would do: the offer stays for this plan.
    refresh = true
    rerender(
      <MockAppState value={{ syncedAt: new Date(Date.now() + 60_000) }}>
        <PlanCard />
        <ToastHost />
      </MockAppState>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Montar de 2h' }))
    expect(await screen.findByText('Roteiro de 2h pronto')).toBeTruthy()
    expect(posts).toEqual([{ minutes: 30 }, { minutes: 120 }])
  })

  test('a failed build says so', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(((_url: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === 'POST' ? json({ message: 'erro' }, 500) : json({ plan: null }),
      )) as typeof fetch)
    card()
    await screen.findByText('Vai jogar agora? Eu monto o caminho.')
    fireEvent.click(screen.getByRole('button', { name: /Montar roteiro/ }))
    expect(await screen.findByText('Não conseguimos montar o roteiro. Tenta de novo.')).toBeTruthy()
  })

  test('redo opens the picker, cancel goes back, end discards the plan', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(((
      _url: string,
      init?: RequestInit,
    ) =>
      Promise.resolve(
        init?.method === 'DELETE' ? json({ ok: true }) : json({ plan: samplePlan }),
      )) as typeof fetch)
    card()
    await screen.findByText('Siga na ordem · 1 de 4')
    fireEvent.click(screen.getByRole('button', { name: /Refazer roteiro/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(screen.getByRole('button', { name: /Encerrar sessão/ }))
    await waitFor(() =>
      expect(screen.getByText('Vai jogar agora? Eu monto o caminho.')).toBeTruthy(),
    )
    expect(fetchSpy.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true)
    // A step was done: no question afterwards.
    expect(screen.queryByText(/O roteiro não rolou/)).toBeNull()
  })

  test('a route closed with no step done asks why, once and optionally', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(((
      _url: string,
      init?: RequestInit,
    ) =>
      Promise.resolve(
        init?.method === 'DELETE'
          ? json({ plan: null, closed: 'session_plan:p', askReason: true })
          : init?.method === 'POST'
            ? json({ ok: true })
            : json({ plan: samplePlan }),
      )) as typeof fetch)
    card()
    await screen.findByText('Siga na ordem · 1 de 4')
    fireEvent.click(screen.getByRole('button', { name: /Encerrar sessão/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Longo demais' }))
    expect(await screen.findByText('Valeu, isso ajuda a melhorar os roteiros.')).toBeTruthy()
    expect(screen.queryByText(/O roteiro não rolou/)).toBeNull()
    const sent = fetchSpy.mock.calls.find(([url]) => String(url).endsWith('/api/plan/reason'))
    expect(JSON.parse(String(sent?.[1]?.body))).toEqual({
      id: 'session_plan:p',
      reason: 'too_long',
    })
  })

  test('failed dismissal keeps the route visible for retry', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(((_url: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === 'DELETE' ? json({}, 503) : json({ plan: samplePlan }),
      )) as typeof fetch)
    card()
    await screen.findByText('Siga na ordem · 1 de 4')
    fireEvent.click(screen.getByRole('button', { name: /Encerrar sessão/ }))
    expect(
      await screen.findByText('Não conseguimos encerrar o roteiro. Tente novamente.'),
    ).toBeTruthy()
    expect(screen.getByText('Siga na ordem · 1 de 4')).toBeTruthy()
    expect(screen.queryByText('Vai jogar agora? Eu monto o caminho.')).toBeNull()
  })

  test('the question can be skipped, and the invite stays usable', () => {
    const skip = mock(() => {})
    show({ plan: null, reasonAsk: { onReason: noop, onSkip: skip } })
    expect(screen.getByText('O roteiro não rolou? Se quiser, conta o porquê.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Montar roteiro/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(skip).toHaveBeenCalled()
  })
})

test('a step names its trophy in the player’s language', () => {
  setLocale('en', { persist: false })
  try {
    const steps = samplePlan.steps.map((s) => ({
      ...s,
      nameEn: `${s.trophy} (EN)`,
      detailEn: 'In English',
    }))
    const { container } = show({ plan: { ...samplePlan, steps } })
    expect(container.querySelector('.route-focus h3')?.textContent).toBe(
      `${samplePlan.steps[samplePlan.nextIndex].trophy} (EN)`,
    )
    expect(container.querySelector('.route-detail')?.textContent).toBe('In English')
  } finally {
    setLocale('pt-BR', { persist: false })
  }
})
