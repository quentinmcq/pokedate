import type { BirthYearPokemon } from '#shared/types/pokemon'
import { defineEventHandler } from 'nitro/h3'
import { createError, getRouterParam } from 'nuxt/server'

export default defineEventHandler((event): BirthYearPokemon[] => {
  const birthday = { day: Number(getRouterParam(event, 'day')), month: Number(getRouterParam(event, 'month')) }
  if (!isBirthday(birthday)) throw createError({ status: 404, message: 'Jour introuvable' })
  const locale = requestLocale(event)
  return birthYearRows(birthday).map(({ yearDigit, exampleYears, pokemonId, bonusPokemon }) => ({
    yearDigit,
    exampleYears,
    pokemon: findPokedexEntry(pokemonId, locale)!,
    bonusPokemon: bonusPokemon.map(({ year, pokemonId: bonusId }) => ({
      year,
      pokemon: { id: bonusId, name: pokemonNameOf(bonusId, locale) },
    })),
  }))
})
