import type { CalendarDate, TypeKey } from '../types/pokemon'
import { pokemonIdFromDate, toIsoDate } from './date'
import { GENERATIONS, POKEMON_COUNT } from './pokemon'

export const QUIZ_MAX_ATTEMPTS = 6

// FNV-1a: the same day gives the same Pokémon to everyone, without a table to keep.
function hashText(text: string) {
  let hash = 0x811c9dc5
  for (const character of text) {
    hash ^= character.codePointAt(0)!
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash
}

// Never the Pokémon of the day's date, which the home page shows by name.
export function dailyQuizPokemonId(day: CalendarDate) {
  const drawnId = (hashText(`quiz:${toIsoDate(day)}`) % POKEMON_COUNT) + 1
  return drawnId === pokemonIdFromDate(day) ? (drawnId % POKEMON_COUNT) + 1 : drawnId
}

export const generationIndexOf = (pokemonId: number) =>
  GENERATIONS.findIndex((generation) => pokemonId >= generation.firstId && pokemonId <= generation.lastId)

export type QuizVerdict = 'right' | 'close' | 'wrong'

interface QuizPokemon {
  id: number
  types: readonly TypeKey[]
}

// Close: a wrong guess that shares a type or the generation of the hidden Pokémon.
export function judgeQuizGuess(guess: QuizPokemon, answer: QuizPokemon): QuizVerdict {
  if (guess.id === answer.id) return 'right'
  const sharesType = guess.types.some((type) => answer.types.includes(type))
  return sharesType || generationIndexOf(guess.id) === generationIndexOf(answer.id) ? 'close' : 'wrong'
}

const VERDICT_SQUARES: Record<QuizVerdict, string> = { right: '🟩', close: '🟨', wrong: '🟥' }

export const quizVerdictGrid = (verdicts: QuizVerdict[]) => verdicts.map((verdict) => VERDICT_SQUARES[verdict]).join('')

export interface QuizProgress {
  day: string
  guessIds: number[]
}

export interface QuizRecord {
  streak: number
  bestStreak: number
  lastSolvedDay: string | null
  solvedCount: number
  fewestAttempts: number | null
  today: QuizProgress | null
}

export const EMPTY_QUIZ_RECORD: QuizRecord = {
  streak: 0,
  bestStreak: 0,
  lastSolvedDay: null,
  solvedCount: 0,
  fewestAttempts: null,
  today: null,
}

export function previousIsoDay(isoDay: string) {
  const date = new Date(`${isoDay}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

export const isQuizFinished = (guessIds: number[], answerId: number) =>
  guessIds.includes(answerId) || guessIds.length >= QUIZ_MAX_ATTEMPTS

// A solved day lengthens the streak when the day before was solved too; a failed one ends it.
export function recordQuizGuess(record: QuizRecord, day: string, guessId: number, answerId: number): QuizRecord {
  const previousGuesses = record.today?.day === day ? record.today.guessIds : []
  if (isQuizFinished(previousGuesses, answerId) || previousGuesses.includes(guessId)) return record
  const guessIds = [...previousGuesses, guessId]
  const updated = { ...record, today: { day, guessIds } }
  if (guessId === answerId) {
    const streak = record.lastSolvedDay === previousIsoDay(day) ? record.streak + 1 : 1
    return {
      ...updated,
      streak,
      bestStreak: Math.max(record.bestStreak, streak),
      lastSolvedDay: day,
      solvedCount: record.solvedCount + 1,
      fewestAttempts: Math.min(guessIds.length, record.fewestAttempts ?? Number.POSITIVE_INFINITY),
    }
  }
  return guessIds.length >= QUIZ_MAX_ATTEMPTS ? { ...updated, streak: 0 } : updated
}

// The streak still alive today: solved today, or yesterday with today yet to be found.
export function currentQuizStreak(record: QuizRecord, day: string) {
  const hasFailedToday =
    record.today?.day === day && record.lastSolvedDay !== day && record.today.guessIds.length >= QUIZ_MAX_ATTEMPTS
  if (hasFailedToday) return 0
  return record.lastSolvedDay === day || record.lastSolvedDay === previousIsoDay(day) ? record.streak : 0
}

const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0
const isIsoDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
const isPokemonId = (value: unknown): value is number =>
  isCount(value) && (value as number) >= 1 && (value as number) <= POKEMON_COUNT

export function sanitizeQuizRecord(stored: unknown): QuizRecord {
  if (!stored || typeof stored !== 'object') return EMPTY_QUIZ_RECORD
  const value = stored as Record<string, unknown>
  const today = value.today as Record<string, unknown> | null | undefined
  const guessIds = Array.isArray(today?.guessIds) ? today.guessIds.filter(isPokemonId).slice(0, QUIZ_MAX_ATTEMPTS) : []
  return {
    streak: isCount(value.streak) ? (value.streak as number) : 0,
    bestStreak: isCount(value.bestStreak) ? (value.bestStreak as number) : 0,
    lastSolvedDay: isIsoDay(value.lastSolvedDay) ? value.lastSolvedDay : null,
    solvedCount: isCount(value.solvedCount) ? (value.solvedCount as number) : 0,
    fewestAttempts: isCount(value.fewestAttempts) ? (value.fewestAttempts as number) : null,
    today: today && isIsoDay(today.day) ? { day: today.day, guessIds } : null,
  }
}
