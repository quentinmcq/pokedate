import type { H3Event } from 'nitro/h3'
import type { Locale } from '#shared/types/pokemon'
import { getQuery } from 'nuxt/server'

export const requestLocale = (event: H3Event): Locale => (getQuery(event).lang === 'en' ? 'en' : 'fr')
