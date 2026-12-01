/* global self, caches, fetch, URL, Response, BUILD_ID, PRECACHED_ASSETS */
// The build prepends `const BUILD_ID` and `const PRECACHED_ASSETS` (see the 'compiled' hook in nuxt.config.ts).

const CACHE_PREFIX = 'pokedate-'
// Where the app leaves the words of the daily reminder (shared/utils/reminder.ts): outside the prefix, kept across
// versions.
const REMINDER_CACHE = 'reminder-pokedate'
const REMINDER_MESSAGE_PATH = '/reminder-message.json'
const SHELL_CACHE = `${CACHE_PREFIX}shell-${BUILD_ID}`
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v1`
// Workers static assets serve offline.html at /offline and redirect the .html address.
const OFFLINE_PAGES = { fr: '/offline', en: '/offline-en' }
const SHELL_URLS = [
  '/',
  '/en',
  ...Object.values(OFFLINE_PAGES),
  '/api/pokedex?lang=fr',
  '/api/pokedex?lang=en',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  ...PRECACHED_ASSETS,
]

const LIVE_PATHS = ['/api/draws', '/api/activity', '/api/events', '/og/', '/_nuxt/builds/']
const IMMUTABLE_PATHS = ['/_nuxt/', '/sprites/', '/cries/', '/icons/']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

async function putInRuntimeCache(request, response) {
  // Audio range requests answer 206, which the Cache API refuses.
  if (response.status !== 200) return
  const cache = await caches.open(RUNTIME_CACHE)
  await cache.put(request, response)
}

async function networkFirst(event, fallback) {
  try {
    const response = await fetch(event.request)
    event.waitUntil(putInRuntimeCache(event.request, response.clone()))
    return response
  } catch (error) {
    const cached = await caches.match(event.request)
    if (cached) return cached
    if (fallback) return (await caches.match(fallback)) ?? Response.error()
    throw error
  }
}

async function cacheFirst(event) {
  const cached = await caches.match(event.request)
  if (cached) return cached
  const response = await fetch(event.request)
  event.waitUntil(putInRuntimeCache(event.request, response.clone()))
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (LIVE_PATHS.some((path) => url.pathname.startsWith(path))) return

  const isEnglishPage = url.pathname === '/en' || url.pathname.startsWith('/en/')
  if (request.mode === 'navigate')
    return event.respondWith(networkFirst(event, isEnglishPage ? OFFLINE_PAGES.en : OFFLINE_PAGES.fr))
  if (IMMUTABLE_PATHS.some((path) => url.pathname.startsWith(path))) return event.respondWith(cacheFirst(event))
  if (url.pathname.startsWith('/api/')) return event.respondWith(networkFirst(event))
})

const DEFAULT_REMINDER = {
  title: 'Qui est-ce\u00a0? · PokéDate',
  body: 'Un nouveau Pokémon mystère t’attend\u00a0: devine-le en 6 essais\u00a0!',
  streakBody: null,
  solvedDay: null,
  url: '/qui-est-ce',
}

// The days as the app writes them: 2026-12-01, in French time, where a new mystery Pokémon starts at midnight.
const parisDay = (moment) =>
  new Intl.DateTimeFormat('fr-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(moment)

async function reminderMessage() {
  const cached = await caches.match(REMINDER_MESSAGE_PATH, { cacheName: REMINDER_CACHE }).catch(() => undefined)
  return cached ? { ...DEFAULT_REMINDER, ...(await cached.json()) } : DEFAULT_REMINDER
}

// The Worker sends an empty push to the players who asked for the daily reminder and have not played today yet: the
// words are the app's, in the player's language, and mention the streak while it is still alive.
self.addEventListener('push', (event) => {
  event.waitUntil(
    reminderMessage().then((message) => {
      const yesterday = parisDay(new Date(Date.now() - 24 * 60 * 60 * 1000))
      const isStreakAlive = message.streakBody && message.solvedDay === yesterday
      return self.registration.showNotification(message.title, {
        body: isStreakAlive ? message.streakBody : message.body,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: 'daily-quiz-reminder',
        data: { url: message.url },
      })
    }),
  )
})

// Counted like the app's events, on the real site only: how many players the reminder brought back.
const countReminderOpened = () =>
  self.location.host === 'pokedate.fr'
    ? fetch('/api/events', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'reminder-open' }),
      }).catch(() => {})
    : Promise.resolve()

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url ?? DEFAULT_REMINDER.url, self.location.origin).href
  event.waitUntil(
    Promise.all([
      countReminderOpened(),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
        const open = windows.find((client) => new URL(client.url).origin === self.location.origin)
        // An open window goes to the quiz; one this service worker does not control yet cannot be steered.
        return open
          ? open.focus().then((client) => client.navigate(url).catch(() => client))
          : self.clients.openWindow(url)
      }),
    ]),
  )
})
