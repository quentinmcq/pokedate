import { visitKindOf } from '#shared/utils/visits'

const FIRST_VISIT_KEY = 'pokedate.first-visit-day'
const VISIT_SESSION_KEY = 'pokedate.visit-counted'
// What a browser keeps once it has revealed, played or published something here.
const EARLIER_VISIT_KEYS = ['pokedate.dex', 'pokedate.quiz', 'pokedate.published-draws', 'pokedate.nickname']

function readStorage(storage: Storage, key: string) {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value)
  } catch {}
}

// Counts the visit once per browser session, and whether the browser had come on an earlier day: Web Analytics
// counts visits, not returns.
export default defineNuxtPlugin((nuxtApp) => {
  const trackEvent = useTrackEvent()
  nuxtApp.hook('app:suspense:resolve', () => {
    if (readStorage(sessionStorage, VISIT_SESSION_KEY)) return
    writeStorage(sessionStorage, VISIT_SESSION_KEY, '1')
    const today = toIsoDate(todayInTimeZone('Europe/Paris'))
    const firstDay = readStorage(localStorage, FIRST_VISIT_KEY)
    const cameBefore = EARLIER_VISIT_KEYS.some((key) => readStorage(localStorage, key) !== null)
    const kind = visitKindOf({ firstDay, today, cameBefore })
    // A browser from before this measure gets a first day long past, so that its next visits still count as returns.
    if (!firstDay) writeStorage(localStorage, FIRST_VISIT_KEY, kind === 'visit-returning' ? '2000-01-01' : today)
    trackEvent('visit')
    trackEvent(kind)
  })
})
