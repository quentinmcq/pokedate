export const TRACKED_EVENTS = [
  'reveal',
  'random',
  'duel',
  'tournament',
  'share',
  'transfer',
  'import',
  'publish',
  'install',
  'pokebrawl',
  'quiz-play',
  'quiz-solve',
  'quiz-share',
] as const

export type TrackedEvent = (typeof TRACKED_EVENTS)[number]

export const isTrackedEvent = (value: unknown): value is TrackedEvent =>
  typeof value === 'string' && (TRACKED_EVENTS as readonly string[]).includes(value)
