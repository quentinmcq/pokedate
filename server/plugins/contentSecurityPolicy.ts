import { definePlugin } from 'nitro'
import { useServerHooks } from 'nuxt/server'
import { addNonceToTags, documentHeaders, randomNonce } from '../utils/contentSecurityPolicy'

const nonces = new WeakMap<object, string>()

export default definePlugin((nitroApp) => {
  const hooks = useServerHooks()

  // Nuxt names itself on every document it renders; nothing needs to know.
  nitroApp.hooks.hook('response', (response) => {
    response.headers.delete('x-powered-by')
  })

  hooks.hook('render:html', (html, { event }) => {
    const nonce = randomNonce()
    nonces.set(event, nonce)
    for (const section of ['head', 'bodyPrepend', 'body', 'bodyAppend'] as const)
      html[section] = html[section].map((part) => addNonceToTags(part, nonce))
    // Vite's dev client reads this tag to put the nonce on the styles it injects.
    if (import.meta.dev) html.head.push(`<meta property="csp-nonce" nonce="${nonce}">`)
    for (const [name, value] of Object.entries(documentHeaders(nonce))) event.res.headers.set(name, value)
  })

  // A streamed document closes with tags added after render:html.
  hooks.hook('render:html:close', (close, { event }) => {
    const nonce = nonces.get(event)
    if (nonce) close.bodyAppend = close.bodyAppend.map((part) => addNonceToTags(part, nonce))
  })
})
