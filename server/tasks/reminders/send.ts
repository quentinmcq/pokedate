import { defineTask } from 'nitro/task'

// A free Worker makes 50 requests at most per run: the cron runs every 10 minutes, each run reminds a few.
const REMINDERS_PER_RUN = 40

/** Reminds the players whose hour has come and who have not played today's « Qui est-ce ? » yet. */
export default defineTask({
  meta: { name: 'reminders:send', description: 'Send the daily « Qui est-ce ? » reminders that are due' },
  async run({ context }) {
    const { DB, VAPID_PRIVATE_KEY } = bindingsFromContext(context)
    if (!DB || !VAPID_PRIVATE_KEY) return { result: 'not configured' }
    const now = new Date()
    const today = todayInParisIso()
    const due = await DB.prepare('SELECT endpoint FROM reminders WHERE remind_hour = ? AND last_sent_day < ? LIMIT ?')
      .bind(now.getUTCHours(), today, REMINDERS_PER_RUN)
      .all<{ endpoint: string }>()
    const endpoints = due.results.map(({ endpoint }) => endpoint)
    if (endpoints.length === 0) return { result: 'none due' }
    // Marked before sending: a run cut short never reminds anyone twice in a day.
    await DB.prepare('UPDATE reminders SET last_sent_day = ? WHERE endpoint IN (SELECT value FROM json_each(?))')
      .bind(today, JSON.stringify(endpoints))
      .run()

    const key = await importVapidKey(VAPID_PRIVATE_KEY)
    const tokens = new Map<string, Promise<string>>()
    const tokenFor = (endpoint: string) => {
      const origin = new URL(endpoint).origin
      if (!tokens.has(origin)) tokens.set(origin, vapidToken(key, endpoint, now.getTime()))
      return tokens.get(origin)!
    }
    const results = await Promise.all(
      endpoints.map(async (endpoint) => ({ endpoint, ...(await sendPush(endpoint, await tokenFor(endpoint))) })),
    )
    const gone = results.filter((result) => result.gone).map(({ endpoint }) => endpoint)
    if (gone.length > 0)
      await DB.prepare('DELETE FROM reminders WHERE endpoint IN (SELECT value FROM json_each(?))')
        .bind(JSON.stringify(gone))
        .run()
    const delivered = results.filter((result) => result.delivered).length
    if (delivered > 0) await addToEventCount(DB, 'reminder-sent', delivered)
    const refused = results.filter((result) => !result.delivered && !result.gone)
    if (refused.length > 0)
      console.warn(
        'Reminders refused',
        refused.map(({ endpoint, status }) => `${new URL(endpoint).host} ${status}`),
      )
    return { result: `${delivered} sent` }
  },
})
