// Imported rather than auto-imported: the unit tests load this file outside Nitro.
import { VAPID_PUBLIC_KEY } from '../../shared/utils/reminder'

const VAPID_SUBJECT = 'https://pokedate.fr'
const TOKEN_HOURS = 12
// A reminder that could not be delivered within a few hours is no longer worth showing: it would wake people at night.
const TIME_TO_LIVE_SECONDS = 4 * 60 * 60

const base64Url = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64url')
const base64UrlOfText = (text: string) => Buffer.from(text).toString('base64url')

/**
 * The VAPID token a push service asks for (RFC 8292): who sends, signed with the private key, for that service only.
 * One token serves every subscription of the same service.
 */
export async function vapidToken(privateKey: CryptoKey, endpoint: string, now = Date.now()) {
  const header = base64UrlOfText(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))
  const claims = base64UrlOfText(
    JSON.stringify({
      aud: new URL(endpoint).origin,
      exp: Math.floor(now / 1000) + TOKEN_HOURS * 60 * 60,
      sub: VAPID_SUBJECT,
    }),
  )
  const unsigned = `${header}.${claims}`
  // Web Crypto signs ECDSA as r‖s, the very form JWT expects.
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    new TextEncoder().encode(unsigned),
  )
  return `${unsigned}.${base64Url(new Uint8Array(signature))}`
}

export const importVapidKey = (jwk: string) =>
  crypto.subtle.importKey('jwk', JSON.parse(jwk) as JsonWebKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])

/**
 * Sends an empty push: the service worker words the notification itself, in the player's language, so the Worker
 * never has to encrypt a payload for every player. Tells whether the subscription is gone (404 or 410: the browser
 * unsubscribed).
 */
export async function sendPush(endpoint: string, token: string) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: `vapid t=${token}, k=${VAPID_PUBLIC_KEY}`,
      ttl: String(TIME_TO_LIVE_SECONDS),
      urgency: 'normal',
      'content-length': '0',
    },
  })
  return { delivered: response.ok, gone: response.status === 404 || response.status === 410, status: response.status }
}
