import { describe, expect, it } from 'vitest'
import { addNonceToTags, contentSecurityPolicy, randomNonce } from '../../server/utils/contentSecurityPolicy'

describe('addNonceToTags', () => {
  it('ajoute le nonce aux balises script, style et link', () => {
    expect(
      addNonceToTags('<script type="module" src="/a.js"></script><style>a{}</style><link rel="icon">', 'abc'),
    ).toBe(
      '<script nonce="abc" type="module" src="/a.js"></script><style nonce="abc">a{}</style><link nonce="abc" rel="icon">',
    )
  })

  it('laisse les balises qui ont déjà un nonce et le reste du texte', () => {
    expect(addNonceToTags('<script nonce="x"></script><p>script</p><scripts>', 'abc')).toBe(
      '<script nonce="x"></script><p>script</p><scripts>',
    )
  })
})

describe('contentSecurityPolicy', () => {
  it('autorise les scripts et styles qui portent le nonce de la requête', () => {
    const policy = contentSecurityPolicy('abc')
    expect(policy).toContain("script-src 'self' https://static.cloudflareinsights.com 'strict-dynamic' 'nonce-abc'")
    expect(policy).toContain("style-src 'self' 'nonce-abc'")
    expect(policy).toContain("frame-ancestors 'none'")
  })

  it('tire un nonce différent à chaque requête', () => {
    expect(randomNonce()).not.toBe(randomNonce())
    expect(randomNonce()).toHaveLength(24)
  })
})
