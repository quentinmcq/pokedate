import { describe, expect, it } from 'vitest'
import { isForeignOrigin } from '../../server/utils/sameOrigin'

describe('isForeignOrigin', () => {
  it('accepte une requête du site lui-même ou sans origine', () => {
    expect(isForeignOrigin('https://pokedate.fr', 'pokedate.fr')).toBe(false)
    expect(isForeignOrigin(undefined, 'pokedate.fr')).toBe(false)
  })

  it('refuse une autre origine, une origine opaque « null » ou illisible', () => {
    expect(isForeignOrigin('https://evil.example', 'pokedate.fr')).toBe(true)
    expect(isForeignOrigin('null', 'pokedate.fr')).toBe(true)
    expect(isForeignOrigin('pas une adresse', 'pokedate.fr')).toBe(true)
  })
})
