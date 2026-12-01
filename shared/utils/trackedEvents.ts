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
  // Once per browser session, and whether the browser had come on an earlier day.
  'visit',
  'visit-new',
  'visit-returning',
] as const

export type TrackedEvent = (typeof TRACKED_EVENTS)[number]

export const isTrackedEvent = (value: unknown): value is TrackedEvent =>
  typeof value === 'string' && (TRACKED_EVENTS as readonly string[]).includes(value)
