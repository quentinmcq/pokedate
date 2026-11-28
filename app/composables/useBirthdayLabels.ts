import type { Birthday } from '#shared/utils/birthdays'

export function useBirthdayLabels() {
  const { t, locale } = useLocaleTools()
  const localePath = useLocalePath()
  const monthFormat = computed(
    () => new Intl.DateTimeFormat(LOCALE_TAGS[locale.value], { month: 'long', timeZone: 'UTC' }),
  )

  const monthName = (month: number) => monthFormat.value.format(new Date(Date.UTC(2000, month - 1, 1)))
  const monthTitle = (month: number) => {
    const name = monthName(month)
    return name.charAt(0).toLocaleUpperCase(LOCALE_TAGS[locale.value]) + name.slice(1)
  }
  const birthdayLabel = ({ day, month }: Birthday) =>
    t(day === 1 ? 'birthday.firstDayLabel' : 'birthday.dayLabel', { day, month: monthName(month) })
  const birthdayLink = (birthday: Birthday) =>
    localePath({ name: 'anniversaire-slug', params: { slug: birthdaySlug(birthday, locale.value) } })

  return { monthName, monthTitle, birthdayLabel, birthdayLink }
}
