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
  // The daily « Qui est-ce ? » reminder: turned on or off, and opened from the notification.
  'reminder-on',
  'reminder-off',
  'reminder-open',
] as const

export type TrackedEvent = (typeof TRACKED_EVENTS)[number]

/** Counted by the Worker itself, never sent by the app. */
export type ServerCountedEvent = 'reminder-sent'

export const isTrackedEvent = (value: unknown): value is TrackedEvent =>
  typeof value === 'string' && (TRACKED_EVENTS as readonly string[]).includes(value)
