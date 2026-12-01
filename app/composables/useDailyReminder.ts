import { REMINDER_CACHE, REMINDER_MESSAGE_PATH, VAPID_PUBLIC_KEY, type ReminderMessage } from '#shared/utils/reminder'

const REMINDER_ENDPOINT = '/api/reminder'

const bytesOfBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (character) => character.charCodeAt(0))

// The service worker only runs in production; Safari on iOS offers push once the app is on the home screen.
const canRemind = () =>
  import.meta.client &&
  !import.meta.dev &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

const currentSubscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription()

const saveSubscription = (endpoint: string) => $fetch(REMINDER_ENDPOINT, { method: 'POST', body: { endpoint } })

/** The daily « Qui est-ce ? » reminder: a notification the next day, unless the quiz was played. */
export function useDailyReminder() {
  const { t } = useI18n()
  const localePath = useLocalePath()
  const trackEvent = useTrackEvent()
  const { record } = useDailyQuiz()
  const isAvailable = ref(false)
  const isOn = ref(false)
  const isBusy = ref(false)

  async function refresh() {
    isAvailable.value = canRemind() && Notification.permission !== 'denied'
    isOn.value = isAvailable.value && Notification.permission === 'granted' && (await currentSubscription()) !== null
  }

  // Left where the service worker finds it, in the page's language, with the streak as it stands: the service worker
  // tells whether it is still alive on the day it shows the reminder.
  async function writeMessage() {
    const { streak, lastSolvedDay } = record.value
    const message: ReminderMessage = {
      title: t('quiz.reminderTitle'),
      body: t('quiz.reminderBody'),
      streakBody: streak > 0 ? t('quiz.reminderStreakBody', { count: streak }, streak) : null,
      solvedDay: lastSolvedDay,
      url: localePath('/qui-est-ce'),
    }
    try {
      await (await caches.open(REMINDER_CACHE)).put(REMINDER_MESSAGE_PATH, Response.json(message))
    } catch {}
  }

  /** Once today's quiz is over: nothing to remind today, and the reminder follows the hour the player plays at. */
  async function markPlayedToday() {
    if (!canRemind() || Notification.permission !== 'granted') return
    const subscription = await currentSubscription()
    if (!subscription) return
    await writeMessage()
    await saveSubscription(subscription.endpoint).catch(() => {})
  }

  async function turnOn(): Promise<'on' | 'blocked' | 'failed'> {
    if ((await Notification.requestPermission()) !== 'granted') return 'blocked'
    try {
      const { pushManager } = await navigator.serviceWorker.ready
      const subscription =
        (await pushManager.getSubscription()) ??
        (await pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytesOfBase64Url(VAPID_PUBLIC_KEY),
        }))
      try {
        await saveSubscription(subscription.endpoint)
      } catch {
        await subscription.unsubscribe()
        return 'failed'
      }
      await writeMessage()
      trackEvent('reminder-on')
      return 'on'
    } catch {
      return 'failed'
    }
  }

  async function turnOff() {
    const subscription = await currentSubscription()
    if (!subscription) return
    await $fetch(`${REMINDER_ENDPOINT}/remove`, { method: 'POST', body: { endpoint: subscription.endpoint } }).catch(
      () => {},
    )
    await subscription.unsubscribe()
    trackEvent('reminder-off')
  }

  async function toggle() {
    isBusy.value = true
    try {
      if (isOn.value) {
        await turnOff()
        return 'off' as const
      }
      return await turnOn()
    } finally {
      isBusy.value = false
      await refresh()
    }
  }

  return { isAvailable, isOn, isBusy, refresh, toggle, markPlayedToday }
}
