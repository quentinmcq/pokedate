import type { CalendarDate, Locale } from '../types/pokemon'
import { isMirrorDate, isValidCalendarDate, mirrorPokemonIdForDate, pokemonIdFromDate } from './date'
import { localizedPagePath } from './localizedPages'
import { EXAMPLE_BIRTH_YEARS } from './pokemonDates'

export type Birthday = Pick<CalendarDate, 'day' | 'month'>

export interface BirthYearRow {
  yearDigit: number
  exampleYears: number[]
  pokemonId: number
  bonusPokemon: { year: number; pokemonId: number }[]
}

// Every day of the calendar, 29 February included, exists in a leap year.
const LEAP_YEAR = 2000
const MONTH_COUNT = 12
const MAX_DAY = 31
const YEAR_DIGITS = 10

const MONTH_SLUGS: Record<Locale, readonly string[]> = {
  fr: [
    'janvier',
    'fevrier',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'aout',
    'septembre',
    'octobre',
    'novembre',
    'decembre',
  ],
  en: [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december',
  ],
}

export const BIRTHDAYS_PAGE = '/anniversaire'

export const isBirthday = ({ day, month }: Birthday) => isValidCalendarDate({ day, month, year: LEAP_YEAR })

export const isLeapDay = ({ day, month }: Birthday) => day === 29 && month === 2

export const isMirrorBirthday = ({ day, month }: Birthday) => isMirrorDate({ day, month, year: LEAP_YEAR })

const numbersUpTo = (count: number) => Array.from({ length: count }, (_, index) => index + 1)

export const BIRTHDAYS: readonly Birthday[] = numbersUpTo(MONTH_COUNT)
  .flatMap((month) => numbersUpTo(MAX_DAY).map((day) => ({ day, month })))
  .filter(isBirthday)

export const birthdaysOfMonth = (month: number) => BIRTHDAYS.filter((birthday) => birthday.month === month)

export function birthdaySlug({ day, month }: Birthday, locale: Locale) {
  const monthSlug = MONTH_SLUGS[locale][month - 1]
  return locale === 'en' ? `${monthSlug}-${day}` : `${day}-${monthSlug}`
}

const FRENCH_SLUG_PATTERN = /^(\d{1,2})-([a-z]+)$/
const ENGLISH_SLUG_PATTERN = /^([a-z]+)-(\d{1,2})$/

// Either language's slug is understood, so that a link copied from the other language still leads to the day.
export function parseBirthdaySlug(slug: unknown): Birthday | null {
  const text = typeof slug === 'string' ? slug.toLowerCase() : ''
  const french = FRENCH_SLUG_PATTERN.exec(text)
  const english = ENGLISH_SLUG_PATTERN.exec(text)
  const [dayText, monthSlug, locale] = french
    ? [french[1], french[2], 'fr' as const]
    : english
      ? [english[2], english[1], 'en' as const]
      : []
  if (!dayText || !monthSlug || !locale) return null
  const birthday = { day: Number(dayText), month: MONTH_SLUGS[locale].indexOf(monthSlug) + 1 }
  return isBirthday(birthday) ? birthday : null
}

export const birthdayPagePath = (birthday: Birthday, locale: Locale) =>
  `${localizedPagePath(BIRTHDAYS_PAGE, locale)}/${birthdaySlug(birthday, locale)}`

export function neighbouringBirthdays(birthday: Birthday) {
  const index = BIRTHDAYS.findIndex(({ day, month }) => day === birthday.day && month === birthday.month)
  return {
    previous: BIRTHDAYS[(index - 1 + BIRTHDAYS.length) % BIRTHDAYS.length]!,
    next: BIRTHDAYS[(index + 1) % BIRTHDAYS.length]!,
  }
}

const exampleYearsEndingWith = (yearDigit: number, birthday: Birthday) =>
  Array.from(
    { length: EXAMPLE_BIRTH_YEARS.last - EXAMPLE_BIRTH_YEARS.first + 1 },
    (_, index) => EXAMPLE_BIRTH_YEARS.first + index,
  ).filter((year) => year % YEAR_DIGITS === yearDigit && isValidCalendarDate({ ...birthday, year }))

// One row per last digit of the birth year. 29 February only keeps the digits a leap year can end with.
export function birthYearRows(birthday: Birthday): BirthYearRow[] {
  return Array.from({ length: YEAR_DIGITS }, (_, yearDigit) => {
    const exampleYears = exampleYearsEndingWith(yearDigit, birthday)
    const [firstYear] = exampleYears
    if (firstYear === undefined) return []
    const bonusPokemon = exampleYears.flatMap((year) => {
      const pokemonId = mirrorPokemonIdForDate({ ...birthday, year })
      return pokemonId ? [{ year, pokemonId }] : []
    })
    return [{ yearDigit, exampleYears, pokemonId: pokemonIdFromDate({ ...birthday, year: firstYear }), bonusPokemon }]
  }).flat()
}
