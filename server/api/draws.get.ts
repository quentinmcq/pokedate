import { defineEventHandler } from 'nitro/h3'
import { createError } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  event.res.headers.set('cache-control', 'no-store')
  const { DB } = cloudflareBindings(event)
  if (!DB) throw createError({ status: 503, message: 'Les derniers tirages sont indisponibles pour le moment.' })
  return listRecentDraws(DB, requestLocale(event))
})
