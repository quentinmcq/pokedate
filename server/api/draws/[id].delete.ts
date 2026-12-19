import { defineEventHandler } from 'nitro/h3'
import { getRequestHeader } from 'nuxt/server'
// The Workers runtime does not hand DELETE bodies to Nitro, so the edit token travels in a header.
export default defineEventHandler(async (event) => {
  const DB = requireDrawsDatabase(event)
  const { drawId, editToken } = readEditRequest(event, { editToken: getRequestHeader(event, 'x-edit-token') })
  await assertWithinRateLimit(event, cloudflareBindings(event).EVENT_RATE_LIMITER)

  const removedPokemonId = await removeDraw(DB, drawId, editToken)
  if (removedPokemonId) forgetCachedCounters(event, countersOfPokemonDraw(removedPokemonId))
  return noContent()
})
