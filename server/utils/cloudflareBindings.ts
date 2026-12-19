import type { H3Event } from 'nitro/h3'
import type { ImagesBinding } from './shareImageComposer'

export interface D1PreparedStatement {
  bind: (...values: unknown[]) => D1PreparedStatement
  all: <Row>() => Promise<{ results: Row[] }>
  first: <Row>() => Promise<Row | null>
  run: () => Promise<{ meta: { changes: number } }>
}

export interface D1Database {
  prepare: (query: string) => D1PreparedStatement
  batch: (statements: D1PreparedStatement[]) => Promise<unknown>
}

interface RateLimiter {
  limit: (options: { key: string }) => Promise<{ success: boolean }>
}

interface AssetsBinding {
  fetch: (request: Request | URL | string) => Promise<Response>
}

export interface PokedateBindings {
  DB?: D1Database
  ASSETS?: AssetsBinding
  IMAGES?: ImagesBinding
  PUBLISH_RATE_LIMITER?: RateLimiter
  EVENT_RATE_LIMITER?: RateLimiter
  SHARE_IMAGE_RATE_LIMITER?: RateLimiter
  /** The private VAPID key, as a JWK: without it, no reminder is sent. */
  VAPID_PRIVATE_KEY?: string
}

type ContextWithCloudflare = { cloudflare?: { env?: PokedateBindings } }

export const bindingsFromContext = (context: unknown): PokedateBindings =>
  (context as ContextWithCloudflare | undefined)?.cloudflare?.env ?? {}

// Nitro v3 hands the Worker env to requests on event.req.runtime, and to scheduled tasks on their context.
export const cloudflareBindings = (event: H3Event) => bindingsFromContext(event.req.runtime)
