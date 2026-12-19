import { defineEventHandler } from 'nitro/h3'
import { createError, getRequestHeader, getRequestIP, readBody } from 'nuxt/server'
/**
 * Keeps a browser's push address for the daily « Qui est-ce ? » reminder, at the hour it asked: the player came at
 * that time, they may well come back at that time. Also sent once the day's quiz is played: nothing to remind today,
 * and the reminder moves to the hour the player plays.
 */
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const { DB, EVENT_RATE_LIMITER } = cloudflareBindings(event)
  const body = await readBody<{ endpoint?: unknown }>(event)
  if (!isPushEndpoint(body?.endpoint)) throw createError({ status: 400, message: 'Adresse de notification invalide.' })
  if (!DB) return noContent()

  const connectionKey = getRequestHeader(event, 'cf-connecting-ip') ?? getRequestIP(event) ?? 'unknown'
  if (EVENT_RATE_LIMITER && !(await EVENT_RATE_LIMITER.limit({ key: connectionKey })).success)
    throw createError({ status: 429, message: 'Trop de demandes, réessaie dans une minute.' })
  const now = new Date()
  await DB.prepare(
    `INSERT INTO reminders (endpoint, remind_hour, created_at, last_sent_day) VALUES (?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET remind_hour = excluded.remind_hour, last_sent_day = excluded.last_sent_day`,
  )
    .bind(body.endpoint, now.getUTCHours(), now.getTime(), todayInParisIso())
    .run()
  return noContent()
})
