import type { QuizRecord } from '#shared/utils/dailyQuiz'

const STORAGE_KEY = 'pokedate.quiz'

function readStoredQuizRecord(): QuizRecord {
  try {
    return sanitizeQuizRecord(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    return EMPTY_QUIZ_RECORD
  }
}

function writeStoredQuizRecord(record: QuizRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {}
}

// The mystery Pokémon changes at midnight in Paris, like the Pokémon of the day; progress stays in the browser.
export function useDailyQuiz() {
  const todayInParis = useState('today-in-paris', () => todayInTimeZone('Europe/Paris'))
  const record = useState<QuizRecord>('daily-quiz-record', () => EMPTY_QUIZ_RECORD)
  const isLoaded = useState('daily-quiz-loaded', () => false)

  const day = computed(() => toIsoDate(todayInParis.value))
  const answerId = computed(() => dailyQuizPokemonId(todayInParis.value))
  const guessIds = computed(() => (record.value.today?.day === day.value ? record.value.today.guessIds : []))
  const isSolved = computed(() => guessIds.value.includes(answerId.value))
  const isFinished = computed(() => isQuizFinished(guessIds.value, answerId.value))
  const streak = computed(() => currentQuizStreak(record.value, day.value))

  function loadQuizRecord() {
    if (isLoaded.value || import.meta.server) return
    isLoaded.value = true
    record.value = readStoredQuizRecord()
  }

  function guess(pokemonId: number) {
    loadQuizRecord()
    record.value = recordQuizGuess(record.value, day.value, pokemonId, answerId.value)
    writeStoredQuizRecord(record.value)
  }

  return {
    todayInParis,
    day,
    answerId,
    record,
    guessIds,
    isSolved,
    isFinished,
    streak,
    isLoaded,
    loadQuizRecord,
    guess,
  }
}
