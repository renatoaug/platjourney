import type { Meta, StoryObj } from '@storybook/react-vite'
import { MockAppState, SAMPLE_DATA } from '../app/app-state'
import { current } from '../fixtures'
import { profileData } from '../pages/profile.stories'
import { Console, ConsoleSkeleton } from './console'
import { rankingData } from './game-cards.stories'

const meta: Meta = { title: 'Components/Console' }
export default meta
type Story = StoryObj

const data = { ...SAMPLE_DATA, current, ranking: rankingData }

// The profile request is seeded through the app cache, so the shelf shows the platinums too.
export const Loaded: Story = {
  render: () => (
    <MockAppState value={{ data, cache: { profile: profileData } }}>
      <Console data={data} />
    </MockAppState>
  ),
}

// Every trophy of the base list earned: the bar turns platinum and the medal at its end shines.
const base = current.groups?.base
const completed = {
  ...data,
  current: {
    ...current,
    progress: 100,
    earned: current.total,
    groups: base && {
      ...current.groups,
      base: { ...base, earned: base.total, remaining: 0 },
    },
  },
}

export const Completed: Story = {
  render: () => (
    <MockAppState value={{ data: completed, cache: { profile: profileData } }}>
      <Console data={completed} />
    </MockAppState>
  ),
}

// PSN has no play time and there is no guide yet: the line of facts is left with what is known.
const noHours = { ...data, current: { ...current, hoursPlayed: null, guide: null } }

export const NoHours: Story = {
  render: () => (
    <MockAppState value={{ data: noHours, cache: { profile: profileData } }}>
      <Console data={noHours} />
    </MockAppState>
  ),
}

export const NothingYet: Story = {
  render: () => (
    <MockAppState value={{ cache: { profile: { ...profileData, platinums: [] } } }}>
      <Console data={{ ...SAMPLE_DATA, current: null, ranking: [] }} />
    </MockAppState>
  ),
}

export const Loading: Story = { render: () => <ConsoleSkeleton /> }
