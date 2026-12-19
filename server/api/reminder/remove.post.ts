import { defineEventHandler } from 'nitro/h3'
import { createError, readBody } from 'nuxt/server'
// A POST rather than a DELETE: on Workers, Nitro never finishes reading the body of a DELETE.
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const { DB } = cloudflareBindings(event)
  const body = await readBody<{ endpoint?: unknown }>(event)
  if (typeof body?.endpoint !== 'string')
    throw createError({ status: 400, message: 'Adresse de notification invalide.' })
  if (DB) await DB.prepare('DELETE FROM reminders WHERE endpoint = ?').bind(body.endpoint).run()
  return noContent()
})
