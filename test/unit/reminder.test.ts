import { describe, expect, it } from 'vitest'
import { isPushEndpoint } from '../../shared/utils/reminder'
import { vapidToken } from '../../server/utils/webPush'

const FIREBASE = 'https://fcm.googleapis.com/fcm/send/abc:def'
const decodeTokenPart = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString())

describe('isPushEndpoint', () => {
  it('accepte les services de notification des navigateurs', () => {
    expect(isPushEndpoint(FIREBASE)).toBe(true)
    expect(isPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/gAAAA')).toBe(true)
    expect(isPushEndpoint('https://web.push.apple.com/QGuQyavXut')).toBe(true)
    expect(isPushEndpoint('https://wns2-par02p.notify.windows.com/w/?token=AwYAAA')).toBe(true)
  })

  it('refuse toute autre adresse, que le Worker n’appelle donc jamais', () => {
    expect(isPushEndpoint('https://example.com/push')).toBe(false)
    expect(isPushEndpoint('https://fcm.googleapis.com.example.com/push')).toBe(false)
    expect(isPushEndpoint('http://fcm.googleapis.com/fcm/send/abc')).toBe(false)
    expect(isPushEndpoint(`${FIREBASE}${'a'.repeat(1000)}`)).toBe(false)
    expect(isPushEndpoint('pas une adresse')).toBe(false)
    expect(isPushEndpoint(42)).toBe(false)
  })
})

describe('vapidToken', () => {
  it('est signé pour le seul service de notification et se vérifie avec la clé publique', async () => {
    const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
    const now = Date.UTC(2026, 11, 1, 17)
    const [header, claims, signature] = (await vapidToken(keys.privateKey, FIREBASE, now)).split('.') as [
      string,
      string,
      string,
    ]
    expect(decodeTokenPart(header)).toEqual({ typ: 'JWT', alg: 'ES256' })
    expect(decodeTokenPart(claims)).toEqual({
      aud: 'https://fcm.googleapis.com',
      exp: now / 1000 + 12 * 60 * 60,
      sub: 'https://pokedate.fr',
    })
    const isValid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      keys.publicKey,
      Buffer.from(signature, 'base64url'),
      new TextEncoder().encode(`${header}.${claims}`),
    )
    expect(isValid).toBe(true)
  })
})
