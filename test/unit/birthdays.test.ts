import { describe, expect, it } from 'vitest'
import {
  BIRTHDAYS,
  birthYearRows,
  birthdayPagePath,
  birthdaySlug,
  neighbouringBirthdays,
  parseBirthdaySlug,
} from '../../shared/utils/birthdays'
import { mirrorPokemonIdForDate, pokemonIdFromDate } from '../../shared/utils/date'

describe('BIRTHDAYS', () => {
  it('compte les 366 jours de l’année, 29 février compris', () => {
    expect(BIRTHDAYS).toHaveLength(366)
    expect(BIRTHDAYS[0]).toEqual({ day: 1, month: 1 })
    expect(BIRTHDAYS).toContainEqual({ day: 29, month: 2 })
    expect(BIRTHDAYS.at(-1)).toEqual({ day: 31, month: 12 })
  })
})

describe('adresses des anniversaires', () => {
  it('écrit le jour dans la langue de la page', () => {
    expect(birthdaySlug({ day: 17, month: 10 }, 'fr')).toBe('17-octobre')
    expect(birthdaySlug({ day: 17, month: 10 }, 'en')).toBe('october-17')
    expect(birthdayPagePath({ day: 1, month: 2 }, 'fr')).toBe('/anniversaire/1-fevrier')
    expect(birthdayPagePath({ day: 15, month: 8 }, 'en')).toBe('/en/birthday/august-15')
  })

  it('relit les deux langues et refuse les jours qui n’existent pas', () => {
    expect(parseBirthdaySlug('17-octobre')).toEqual({ day: 17, month: 10 })
    expect(parseBirthdaySlug('october-17')).toEqual({ day: 17, month: 10 })
    expect(parseBirthdaySlug('29-fevrier')).toEqual({ day: 29, month: 2 })
    expect(parseBirthdaySlug('30-fevrier')).toBeNull()
    expect(parseBirthdaySlug('april-31')).toBeNull()
    expect(parseBirthdaySlug('17-brumaire')).toBeNull()
    expect(parseBirthdaySlug(undefined)).toBeNull()
  })

  it('chaque jour se retrouve depuis son adresse', () => {
    for (const birthday of BIRTHDAYS)
      for (const locale of ['fr', 'en'] as const)
        expect(parseBirthdaySlug(birthdaySlug(birthday, locale))).toEqual(birthday)
  })

  it('passe d’un jour à l’autre, d’une année sur l’autre', () => {
    expect(neighbouringBirthdays({ day: 1, month: 3 })).toEqual({
      previous: { day: 29, month: 2 },
      next: { day: 2, month: 3 },
    })
    expect(neighbouringBirthdays({ day: 31, month: 12 }).next).toEqual({ day: 1, month: 1 })
    expect(neighbouringBirthdays({ day: 1, month: 1 }).previous).toEqual({ day: 31, month: 12 })
  })
})

describe('birthYearRows', () => {
  it('donne un Pokémon par dernier chiffre de l’année de naissance', () => {
    const rows = birthYearRows({ day: 17, month: 10 })
    expect(rows.map((row) => row.yearDigit)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(rows.map((row) => row.pokemonId)).toEqual([700, 701, 702, 703, 704, 705, 706, 707, 708, 709])
    expect(rows[6]?.exampleYears).toEqual([1986, 1996, 2006, 2016])
    expect(rows.every((row) => row.bonusPokemon.length === 0)).toBe(true)
  })

  it('donne exactement le Pokémon de chaque date complète', () => {
    for (const birthday of BIRTHDAYS)
      for (const row of birthYearRows(birthday))
        for (const year of row.exampleYears) {
          expect(year % 10).toBe(row.yearDigit)
          expect(pokemonIdFromDate({ ...birthday, year })).toBe(row.pokemonId)
        }
  })

  it('000 donne le n° 1000', () => {
    expect(birthYearRows({ day: 10, month: 10 }).map((row) => row.pokemonId)).toEqual([1000, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('ne garde pour le 29 février que les années bissextiles', () => {
    const rows = birthYearRows({ day: 29, month: 2 })
    expect(rows.map((row) => row.yearDigit)).toEqual([0, 2, 4, 6, 8])
    expect(rows.map((row) => row.pokemonId)).toEqual([920, 922, 924, 926, 928])
    expect(rows[0]?.exampleYears).toEqual([1980, 2000, 2020])
    expect(rows[1]?.exampleYears).toEqual([1992, 2012])
  })

  it('ajoute le Pokémon bonus de chaque année pour une date miroir', () => {
    const rows = birthYearRows({ day: 4, month: 4 })
    expect(rows.map((row) => row.pokemonId)).toEqual([440, 441, 442, 443, 444, 445, 446, 447, 448, 449])
    expect(rows[0]?.bonusPokemon).toEqual([
      { year: 1980, pokemonId: 1010 },
      { year: 1990, pokemonId: 1020 },
      { year: 2000, pokemonId: 1005 },
      { year: 2010, pokemonId: 1015 },
      { year: 2020, pokemonId: 1025 },
    ])
    for (const row of rows)
      for (const { year, pokemonId } of row.bonusPokemon)
        expect(mirrorPokemonIdForDate({ day: 4, month: 4, year })).toBe(pokemonId)
  })
})
