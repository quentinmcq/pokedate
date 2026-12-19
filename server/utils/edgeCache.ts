import type { H3Event } from 'nitro/h3'
import type { Locale } from '#shared/types/pokemon'
import { getRequestURL } from 'nuxt/server'

interface EdgeCache {
  match: (request: Request) => Promise<Response | undefined>
  put: (request: Request, response: Response) => Promise<void>
  delete: (request: Request) => Promise<boolean>
}

// Worker responses never reach the CDN cache: only the Cache API (one per data centre) keeps them.
export const edgeCache = () => (globalThis as { caches?: { default?: EdgeCache } }).caches?.default

const COUNTERS_MAX_AGE_SECONDS = 60

export const activityCachePath = (locale: Locale) => `/api/activity?lang=${locale}`
export const revealsCachePath = (pokemonId: number) => `/api/pokemon/${pokemonId}/reveals`

const cacheKeyFor = (event: H3Event, path: string) => new Request(new URL(path, getRequestURL(event).origin).href)

// Counters read D1 on every page view: a minute-old answer is good enough, and the visitor's own
// publication clears it in their data centre (see forgetCachedCounters).
export async function cachedCounter<Body>(event: H3Event, path: string, readCounter: () => Promise<Body>) {
  const cache = edgeCache()
  const cacheKey = cacheKeyFor(event, path)
  const cached = await cache?.match(cacheKey)
  if (cached) return cached

  const response = new Response(JSON.stringify(await readCounter()), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${COUNTERS_MAX_AGE_SECONDS}`,
    },
  })
  if (cache) event.waitUntil(cache.put(cacheKey, response.clone()))
  return response
}

export function forgetCachedCounters(event: H3Event, paths: string[]) {
  const cache = edgeCache()
  if (!cache) return
  event.waitUntil(Promise.all(paths.map((path) => cache.delete(cacheKeyFor(event, path)))))
}

export const countersOfPokemonDraw = (pokemonId: number | null) => [
  activityCachePath('fr'),
  activityCachePath('en'),
  ...(pokemonId ? [revealsCachePath(pokemonId)] : []),
]
