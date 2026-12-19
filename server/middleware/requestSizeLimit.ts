import { defineEventHandler } from 'nitro/h3'
import { createError, getRequestHeader } from 'nuxt/server'

// The API only takes small JSON bodies.
const MAX_REQUEST_BYTES = 2_000_000

export default defineEventHandler((event) => {
  if (event.req.method === 'GET' || event.req.method === 'HEAD') return
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > MAX_REQUEST_BYTES)
    throw createError({ status: 413, message: 'Requête trop volumineuse.' })
})
