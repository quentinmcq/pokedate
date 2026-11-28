// Imported rather than auto-imported: the unit tests load this file outside Nitro.
import { createError, getRequestHeader, getRequestHost, type H3Event } from 'h3'

// Browsers send `Origin: null` from sandboxed frames, file: pages and some redirects: never ours.
export function isForeignOrigin(origin: string | undefined, host: string) {
  if (!origin) return false
  if (!URL.canParse(origin)) return true
  return new URL(origin).host !== host
}

export function assertSameOrigin(event: H3Event) {
  if (isForeignOrigin(getRequestHeader(event, 'origin'), getRequestHost(event, { xForwardedHost: true })))
    throw createError({ statusCode: 403, message: 'Requête refusée.' })
}
