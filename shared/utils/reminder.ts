/**
 * The daily reminder of « Qui est-ce ? »: a notification the next day, at the hour the player asked, unless they have
 * already played that day. Visitors came once, for one date, and never again: nothing reached them afterwards.
 */

/** The public half of the key the Worker signs its pushes with (VAPID); the private half is a Worker secret. */
export const VAPID_PUBLIC_KEY =
  'BNVu4cPai-tBg1I9REIvT_ehu9vFxGO5F0jSZ3VfHg8x9r4XaNmvPoWbhKBLrlcDHPHO0YJ4j4DuoHeM638Lf-g'

// The Worker only ever calls these push services, never an address a visitor made up.
const PUSH_SERVICE_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/,
  /\.notify\.windows\.com$/,
]

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000 || !URL.canParse(value)) return false
  const url = new URL(value)
  return url.protocol === 'https:' && PUSH_SERVICE_HOSTS.some((host) => host.test(url.hostname))
}

/** What the notification says; the app writes it where the service worker reads it, in the player's language. */
export interface ReminderMessage {
  title: string
  body: string
  /** Said instead of `body` while the streak is alive: solved yesterday, today still to play. */
  streakBody: string | null
  solvedDay: string | null
  url: string
}

/** Where the app leaves the message for the service worker (service-worker/sw.js keeps this cache). */
export const REMINDER_CACHE = 'reminder-pokedate'
export const REMINDER_MESSAGE_PATH = '/reminder-message.json'
