import { defineEventHandler } from 'nitro/h3'
import { createError, getRouterParam } from 'nuxt/server'

export default defineEventHandler((event) => {
  const pokemon = findPokemon(Number(getRouterParam(event, 'id')), requestLocale(event))
  if (!pokemon) throw createError({ status: 404, message: 'Pokémon introuvable' })
  return pokemon
})
