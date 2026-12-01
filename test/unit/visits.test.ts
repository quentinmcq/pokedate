import { describe, expect, it } from 'vitest'
import { visitKindOf } from '../../shared/utils/visits'

describe('visitKindOf', () => {
  it('compte un retour quand le premier jour est passé', () => {
    expect(visitKindOf({ firstDay: '2026-11-30', today: '2026-12-01', cameBefore: true })).toBe('visit-returning')
    expect(visitKindOf({ firstDay: '2026-12-01', today: '2026-12-01', cameBefore: true })).toBe('visit-new')
  })

  it('reconnaît un navigateur venu avant la mesure à ce qu’il a gardé', () => {
    expect(visitKindOf({ firstDay: null, today: '2026-12-01', cameBefore: true })).toBe('visit-returning')
    expect(visitKindOf({ firstDay: null, today: '2026-12-01', cameBefore: false })).toBe('visit-new')
  })
})
