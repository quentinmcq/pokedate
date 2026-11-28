import { describe, expect, it } from 'vitest'
import { pokemonIdFromDate } from '../../shared/utils/date'
import {
  currentQuizStreak,
  dailyQuizPokemonId,
  EMPTY_QUIZ_RECORD,
  judgeQuizGuess,
  previousIsoDay,
  QUIZ_MAX_ATTEMPTS,
  quizVerdictGrid,
  recordQuizGuess,
  sanitizeQuizRecord,
} from '../../shared/utils/dailyQuiz'

const PIKACHU = { id: 25, types: ['electric'] } as const
const RAICHU = { id: 26, types: ['electric'] } as const
const ARCANINE = { id: 59, types: ['fire'] } as const
const TORCHIC = { id: 255, types: ['fire'] } as const
const MUDKIP = { id: 258, types: ['water'] } as const

describe('dailyQuizPokemonId', () => {
  it('donne le même Pokémon toute la journée et un autre le lendemain, jamais celui de la date', () => {
    const days = Array.from({ length: 365 }, (_, index) => {
      const date = new Date(Date.UTC(2026, 0, 1 + index))
      return { day: date.getUTCDate(), month: date.getUTCMonth() + 1, year: date.getUTCFullYear() }
    })
    const ids = days.map(dailyQuizPokemonId)
    expect(dailyQuizPokemonId({ day: 28, month: 11, year: 2026 })).toBe(
      dailyQuizPokemonId({ day: 28, month: 11, year: 2026 }),
    )
    expect(new Set(ids).size).toBeGreaterThan(250)
    days.forEach((day, index) => {
      expect(ids[index]).toBeGreaterThanOrEqual(1)
      expect(ids[index]).toBeLessThanOrEqual(1025)
      expect(ids[index]).not.toBe(pokemonIdFromDate(day))
    })
  })
})

describe('judgeQuizGuess', () => {
  it('distingue la bonne réponse, un Pokémon proche (type ou génération) et un mauvais', () => {
    expect(judgeQuizGuess(PIKACHU, PIKACHU)).toBe('right')
    expect(judgeQuizGuess(RAICHU, PIKACHU)).toBe('close')
    expect(judgeQuizGuess(ARCANINE, PIKACHU)).toBe('close')
    expect(judgeQuizGuess(MUDKIP, PIKACHU)).toBe('wrong')
    expect(judgeQuizGuess(TORCHIC, ARCANINE)).toBe('close')
    expect(quizVerdictGrid(['wrong', 'close', 'right'])).toBe('🟥🟨🟩')
  })
})

describe('recordQuizGuess', () => {
  it('allonge la série quand la veille était trouvée, la recommence sinon', () => {
    const yesterday = recordQuizGuess(EMPTY_QUIZ_RECORD, '2026-11-27', 25, 25)
    expect(yesterday).toMatchObject({ streak: 1, bestStreak: 1, solvedCount: 1, fewestAttempts: 1 })
    const today = recordQuizGuess(recordQuizGuess(yesterday, '2026-11-28', 4, 25), '2026-11-28', 25, 25)
    expect(today).toMatchObject({ streak: 2, bestStreak: 2, solvedCount: 2, fewestAttempts: 1 })
    expect(today.today).toEqual({ day: '2026-11-28', guessIds: [4, 25] })
    expect(recordQuizGuess(today, '2026-12-01', 25, 25)).toMatchObject({ streak: 1, bestStreak: 2 })
  })

  it('ignore les essais en double et ceux d’une partie finie, et coupe la série après le dernier essai raté', () => {
    let record = recordQuizGuess(EMPTY_QUIZ_RECORD, '2026-11-27', 25, 25)
    record = recordQuizGuess(record, '2026-11-28', 1, 25)
    expect(recordQuizGuess(record, '2026-11-28', 1, 25)).toBe(record)
    for (let id = 2; id <= QUIZ_MAX_ATTEMPTS; id++) record = recordQuizGuess(record, '2026-11-28', id, 25)
    expect(record.today?.guessIds).toHaveLength(QUIZ_MAX_ATTEMPTS)
    expect(record.streak).toBe(0)
    expect(currentQuizStreak(record, '2026-11-28')).toBe(0)
    expect(recordQuizGuess(record, '2026-11-28', 25, 25)).toBe(record)
  })

  it('garde la série de la veille tant que le jour n’est pas joué', () => {
    const record = recordQuizGuess(EMPTY_QUIZ_RECORD, '2026-11-27', 25, 25)
    expect(currentQuizStreak(record, '2026-11-28')).toBe(1)
    expect(currentQuizStreak(record, '2026-11-29')).toBe(0)
    expect(previousIsoDay('2026-03-01')).toBe('2026-02-28')
  })
})

describe('sanitizeQuizRecord', () => {
  it('retrouve une partie enregistrée et écarte les valeurs abîmées', () => {
    const record = {
      ...EMPTY_QUIZ_RECORD,
      streak: 3,
      lastSolvedDay: '2026-11-27',
      today: { day: '2026-11-28', guessIds: [4, 9999] },
    }
    expect(sanitizeQuizRecord(JSON.parse(JSON.stringify(record)))).toEqual({
      ...record,
      today: { day: '2026-11-28', guessIds: [4] },
    })
    expect(sanitizeQuizRecord('n’importe quoi')).toEqual(EMPTY_QUIZ_RECORD)
    expect(sanitizeQuizRecord({ streak: -1, lastSolvedDay: 'hier' })).toEqual(EMPTY_QUIZ_RECORD)
  })
})
