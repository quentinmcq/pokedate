import { defineEventHandler } from 'nitro/h3'
import { getRequestURL, sendRedirect, useRuntimeConfig } from 'nuxt/server'

export default defineEventHandler((event) => {
  const redirectUrl = canonicalRedirectUrl(getRequestURL(event), useRuntimeConfig().public.siteUrl)
  if (redirectUrl) return sendRedirect(event, redirectUrl, 301)
})
