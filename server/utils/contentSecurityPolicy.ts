const NONCE_BYTES = 18

export const contentSecurityPolicy = (nonce: string) =>
  [
    "default-src 'self'",
    "base-uri 'none'",
    "connect-src 'self' https://cloudflareinsights.com",
    "worker-src 'self'",
    "font-src 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "img-src 'self' data:",
    "media-src 'self'",
    "object-src 'none'",
    `script-src 'self' https://static.cloudflareinsights.com 'strict-dynamic' 'nonce-${nonce}'`,
    "script-src-attr 'none'",
    // <style> tags carry the nonce; only style attributes (page accent, Vue bindings) stay inline.
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    'upgrade-insecure-requests',
  ].join('; ')

// Headers that only make sense on documents; the ones every response shares are route rules in nuxt.config.
export const documentHeaders = (nonce: string) => ({
  'content-security-policy': contentSecurityPolicy(nonce),
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'origin-agent-cluster': '?1',
  'permissions-policy':
    'camera=(), display-capture=(), fullscreen=(), geolocation=(), microphone=(), payment=(), usb=()',
  'x-dns-prefetch-control': 'off',
})

const TAG_WITHOUT_NONCE_RE = /<(script|style|link)\b(?![^>]*\snonce=)/gi

export const addNonceToTags = (html: string, nonce: string) =>
  html.replace(TAG_WITHOUT_NONCE_RE, (tag) => `${tag} nonce="${nonce}"`)

export const randomNonce = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(NONCE_BYTES))))
