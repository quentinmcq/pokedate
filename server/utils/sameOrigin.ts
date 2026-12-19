// Imported rather than auto-imported: the unit tests load this file outside Nitro.
import type { H3Event } from 'nitro/h3'
import { createError, getRequestHeader, getRequestHost } from 'nuxt/server'

// Browsers send `Origin: null` from sandboxed frames, file: pages and some redirects: never ours.
export function isForeignOrigin(origin: string | undefined, host: string) {
  if (!origin) return false
  if (!URL.canParse(origin)) return true
  return new URL(origin).host !== host
}

export function assertSameOrigin(event: H3Event) {
  if (isForeignOrigin(getRequestHeader(event, 'origin'), getRequestHost(event, { xForwardedHost: true })))
    throw createError({ status: 403, message: 'Requête refusée.' })
}
