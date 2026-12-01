import { describe, expect, test } from 'bun:test'
import { campaignGame } from '../../src/fixtures/campaign'
import {
  campaignOrder,
  campaignPanels,
  campaignTrack,
  trophyKey,
} from '../../src/lib/campaign-track'
import { roadLayout } from '../../src/lib/journey-road-layout'
import type { CurrentGame, GuideDetail, Trophy } from '../../src/lib/types'

function trophy(id: number, extra: Partial<Trophy> = {}): Trophy {
  return {
    id,
    name: `Trophy ${id}`,
    detail: 'Objective',
    groupId: 'default',
    type: 'bronze',
    earned: false,
    ...extra,
  }
}

function game(trophies: Trophy[], guide: Partial<GuideDetail> = {}): CurrentGame {
  return {
    ...campaignGame,
    focus: null,
    trophies,
    guide: {
      ...(campaignGame.guide as GuideDetail),
      trophyKinds: [],
      roadmap: [],
      storyline: { unit: 'mission', total: 91 },
      trophyPlaces: [],
      ...guide,
    },
  }
}

describe('campaign openings', () => {
  test('places every trophy the guide names once, repeated names included', () => {
    const items = [trophy(1), trophy(2), trophy(3), trophy(4)]
    const track = campaignTrack(
      game(items, {
        trophyPlaces: [
          { trophy: 'Trophy 1', from: 30 },
          { trophy: 'Trophy 2', from: 30 },
          { trophy: 'Trophy 3', from: 30 },
          { trophy: 'Trophy 4', from: 31 },
          { trophy: 'Trophy 1', from: 30 },
        ],
        trophyKinds: [{ trophy: 'Trophy 3', kind: 'natural' }],
      }),
    )
    expect(track?.unplaced).toEqual([])
  })

  test('uses a range’s opening, never projected completion; whole-campaign objectives stay below', () => {
    const track = campaignTrack(
      game([trophy(1), trophy(2), trophy(3)], {
        trophyPlaces: [
          { trophy: 'Trophy 1', from: 28, to: 92 },
          { trophy: 'Trophy 2', from: 1, to: 92 },
          { trophy: 'Trophy 3', from: 92 },
        ],
      }),
    )
    expect(track?.unplaced.map((t) => t.id)).toEqual([2, 3])
  })

  test('matches localized names uniquely and excludes ambiguous names, DLC, invalid positions and platinum', () => {
    const items = [
      trophy(1, { nameEn: 'Translated' }),
      trophy(2, { name: 'Same' }),
      trophy(3, { name: 'Same' }),
      trophy(4, { groupId: 'dlc' }),
      trophy(5, { type: 'platinum' }),
      trophy(6),
    ]
    const track = campaignTrack(
      game(items, {
        trophyPlaces: [
          { trophy: 'Translated', from: 4 },
          { trophy: 'Same', from: 5 },
          { trophy: 'Trophy 4', from: 6 },
          { trophy: 'Trophy 5', from: 91 },
          { trophy: 'Trophy 6', from: Number.NaN },
          { trophy: 'Trophy 6', from: 0 },
          { trophy: 'Trophy 6', from: 1.5 },
          { trophy: 'Trophy 6', from: 10, to: 2 },
        ],
      }),
    )
    expect(track?.unplaced.map((t) => t.id)).toEqual([2, 3, 6])
  })
})

describe('campaign evidence', () => {
  test('chapter boundaries come from explicit completion objectives, with a final unnamed stretch', () => {
    const data = game(
      [
        trophy(1, { detailEn: 'Complete Chapter 1.' }),
        trophy(2, { detail: 'Conclua o Capítulo 2.' }),
        trophy(3, { detailEn: 'Complete the final mission.' }),
      ],
      {
        trophyKinds: [1, 2, 3].map((n) => ({ trophy: `Trophy ${n}`, kind: 'natural' })),
        trophyPlaces: [
          { trophy: 'Trophy 1', from: 23 },
          { trophy: 'Trophy 2', from: 34 },
          { trophy: 'Trophy 3', from: 91 },
        ],
      },
    )
    // Each named chapter carries the trophy that completes it; the final stretch has none.
    expect(campaignTrack(data)?.chapters).toEqual([
      { from: 1, to: 23, number: 1, trophy: data.trophies[0] },
      { from: 24, to: 34, number: 2, trophy: data.trophies[1] },
      { from: 35, to: 91, finale: true },
    ])
    data.trophies[0].detailEn = 'Find a collectible in Chapter 1.'
    expect(campaignTrack(data)?.chapters).toEqual([{ from: 1, to: 91, finale: true }])
  })

  test('earned counters do not locate the player and unknown position is never replaced by the focus', () => {
    const data = game(
      [trophy(1, { earned: true, progressValue: 100, progressTarget: 100 }), trophy(2)],
      {
        trophyPlaces: [
          { trophy: 'Trophy 1', from: 80 },
          { trophy: 'Trophy 2', from: 45 },
        ],
      },
    )
    data.focus = { phases: [], trophy: data.trophies[1] }
    expect(campaignTrack(data)?.at).toBeUndefined()
    data.trophies[0] = trophy(1, { earned: true })
    expect(campaignTrack(data)?.at).toBe(80)
  })

  test('missing, invalid, freely ordered and unmatched guides use the existing route', () => {
    const data = game([trophy(1)])
    expect(campaignTrack({ ...data, guide: null })).toBeUndefined()
    expect(campaignTrack(data)).toBeUndefined()
    expect(campaignTrack(game(data.trophies, { storyline: null }))).toBeUndefined()
    expect(
      campaignTrack(
        game(data.trophies, {
          storyline: { unit: 'mission', total: 0 },
          trophyPlaces: [{ trophy: 'Trophy 1', from: 1 }],
        }),
      ),
    ).toBeUndefined()
    expect(
      campaignTrack(game(data.trophies, { trophyPlaces: [{ trophy: 'Missing', from: 1 }] })),
    ).toBeUndefined()
    const free = { unit: 'mission' as const, total: 3, order: 'free' }
    expect(
      campaignTrack(
        game(data.trophies, { storyline: free, trophyPlaces: [{ trophy: 'Trophy 1', from: 1 }] }),
      ),
    ).toBeUndefined()
  })

  test('chapter units use their actual steps', () => {
    const data = game([trophy(1)], {
      storyline: { unit: 'chapter', total: 1 },
      trophyPlaces: [{ trophy: 'Trophy 1', from: 1 }],
    })
    const track = campaignTrack(data)
    expect(track?.chapters).toEqual([{ from: 1, to: 1, number: 1 }])
  })
})

describe('suggestions and counters', () => {
  test('uses live trophy state for focus, then falls back to the existing journey order', () => {
    const data = game([trophy(1, { earned: true }), trophy(2), trophy(3)], {
      trophyPlaces: [
        { trophy: 'Trophy 1', from: 10 },
        { trophy: 'Trophy 2', from: 20 },
        { trophy: 'Trophy 3', from: 30 },
      ],
    })
    data.focus = { phases: [], trophy: { ...data.trophies[2], detail: 'stale copy' } }
    expect(campaignOrder(data).next).toBe(data.trophies[2])
    data.focus.trophy = data.trophies[0]
    expect(campaignOrder(data).next).toBe(data.trophies[1])
    expect(trophyKey(data.trophies[1])).toBe('default:2')
  })

  test('completed and unobtainable games offer no next trophy; no guide offers no fabricated recommendation', () => {
    const data = game([trophy(1), trophy(2, { type: 'platinum', earned: true })])
    expect(campaignOrder(data).next).toBeUndefined()
    expect(campaignPanels(data).now).toEqual([])
    expect(campaignOrder({ ...data, guide: null }).next).toBeUndefined()
    const blocked = game([trophy(1)], { unobtainable: 'Servers closed' })
    expect(campaignOrder(blocked).next).toBeUndefined()
  })

  test('Now retains server focus and includes only known reachable openings in journey order', () => {
    const data = game([trophy(1, { earned: true }), trophy(2), trophy(3), trophy(4), trophy(5)], {
      trophyPlaces: [
        { trophy: 'Trophy 1', from: 30 },
        { trophy: 'Trophy 2', from: 31 },
        { trophy: 'Trophy 3', from: 60 },
        { trophy: 'Trophy 4', from: 10 },
      ],
    })
    data.focus = { phases: [], trophy: data.trophies[4] }
    expect(campaignPanels(data).now.map((t) => t.id)).toEqual([5, 2, 4])
  })

  test('counters need both finite PSN numbers and a positive target; full counters remain pending', () => {
    const data = game([
      trophy(1, { progressValue: 0, progressTarget: 10 }),
      trophy(2, { progressValue: 100, progressTarget: 100 }),
      trophy(3, { progressValue: null, progressTarget: 10 }),
      trophy(4, { progressValue: 20, progressTarget: 0 }),
      trophy(5, { progressValue: Number.NaN, progressTarget: 10 }),
      trophy(6, { progressValue: 5, progressTarget: 10, earned: true }),
    ])
    expect(campaignPanels(data).counters.map((t) => t.id)).toEqual([2, 1])
    expect(data.trophies[1].earned).toBe(false)
  })
})

describe('the road', () => {
  test('a trophy that opens when a chapter ends belongs to the next chapter, after that step', () => {
    // GTA VI: the bowling robbery opens once mission 23 ends Chapter 1; the story trophy ends it.
    const data = game(
      [
        trophy(1, { detail: 'Conclua o Capítulo 1.' }),
        trophy(2, { name: 'Bora pro boliche' }),
        trophy(3, { detail: 'Conclua o Capítulo 2.' }),
      ],
      {
        trophyKinds: [
          { trophy: 'Trophy 1', kind: 'natural' },
          { trophy: 'Bora pro boliche', kind: 'hunt' },
          { trophy: 'Trophy 3', kind: 'natural' },
        ],
        trophyPlaces: [
          { trophy: 'Trophy 1', from: 23 },
          { trophy: 'Bora pro boliche', from: 23 },
          { trophy: 'Trophy 3', from: 34 },
        ],
      },
    )
    const road = roadLayout(data, campaignTrack(data))
    const stop = (name: string) => road.stops.find((s) => s.trophy.name === name)
    expect(stop('Trophy 1')).toMatchObject({ chapter: 0, closes: 1, story: true })
    expect(stop('Bora pro boliche')?.story).toBe(false)
    expect(stop('Trophy 1')?.after).toBeUndefined()
    expect(stop('Bora pro boliche')).toMatchObject({ chapter: 1, after: true, from: 23 })
    // Once players set its place, the stop says where they usually got it, in that chapter.
    const played = {
      ...data,
      guide: {
        ...(data.guide as GuideDetail),
        trophySteps: [{ trophy: 'Bora pro boliche', step: 40, players: 5 }],
      },
    }
    const moved = roadLayout(played, campaignTrack(played)).stops.find(
      (s) => s.trophy.name === 'Bora pro boliche',
    )
    expect(moved).toMatchObject({ around: 40, chapter: 2 })
    expect(moved?.after).toBeUndefined()

    // A count with no end in the guide (8 garages from mission 28) reads where players close it.
    const garages = game(
      [
        trophy(1, { detail: 'Conclua o Capítulo 1.' }),
        trophy(2, { name: 'Tudo reservado', progressValue: 2, progressTarget: 8 }),
        trophy(3, { detail: 'Conclua o Capítulo 2.' }),
      ],
      {
        trophyKinds: [
          { trophy: 'Trophy 1', kind: 'natural' },
          { trophy: 'Tudo reservado', kind: 'hunt' },
          { trophy: 'Trophy 3', kind: 'natural' },
        ],
        trophyPlaces: [
          { trophy: 'Trophy 1', from: 23 },
          { trophy: 'Tudo reservado', from: 28 },
          { trophy: 'Trophy 3', from: 70 },
        ],
        trophySteps: [{ trophy: 'Tudo reservado', step: 66, players: 5 }],
      },
    )
    expect(
      roadLayout(garages, campaignTrack(garages)).stops.find(
        (s) => s.trophy.name === 'Tudo reservado',
      ),
    ).toMatchObject({ around: 66, chapter: 1 })
    // A stretch (mission 48 to after the story) too: the stop reads where players got it.
    const laundry = game([trophy(1, { name: 'Lavou' })], {
      trophyKinds: [{ trophy: 'Lavou', kind: 'grind' }],
      trophyPlaces: [{ trophy: 'Lavou', from: 48, to: 92 }],
      trophySteps: [{ trophy: 'Lavou', step: 80, players: 4 }],
    })
    expect(roadLayout(laundry, campaignTrack(laundry)).stops[0]).toMatchObject({ around: 80 })
  })
})
