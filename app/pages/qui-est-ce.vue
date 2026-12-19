<script setup lang="ts">
import type { PokedexEntry } from '#shared/types/pokemon'
import type { QuizVerdict } from '#shared/utils/dailyQuiz'

const { resetAccent } = usePageAccent()
const { t, locale } = useLocaleTools()
const localePath = useLocalePath()
const absoluteUrl = useAbsoluteUrl()
const trackEvent = useTrackEvent()
const shareLink = useShareLink()
const { recordDiscovery } = usePokedex()
const { todayInParis, answerId, record, guessIds, isSolved, isFinished, streak, isLoaded, loadQuizRecord, guess } =
  useDailyQuiz()
resetAccent()

// The names only serve the guesses: fetched by the browser, they keep the page light.
const {
  data: entries,
  error: entriesError,
  refresh: retryEntries,
} = useFetch<PokedexEntry[]>('/api/pokedex', {
  key: () => `quiz-entries-${locale.value}`,
  query: { lang: locale },
  server: false,
  lazy: true,
})

const reminder = useDailyReminder()
const { showToast } = useToast()
onMounted(() => {
  loadQuizRecord()
  void reminder.refresh()
})

const REMINDER_TOASTS = {
  on: 'quiz.reminderOn',
  off: 'quiz.reminderOff',
  blocked: 'quiz.reminderBlocked',
  failed: 'quiz.reminderFailed',
} as const

async function toggleReminder() {
  showToast(t(REMINDER_TOASTS[await reminder.toggle()]))
}

const entriesById = computed(() => new Map((entries.value ?? []).map((entry) => [entry.id, entry])))
const answer = computed(() => entriesById.value.get(answerId.value))

const formattedDay = computed(() => {
  const { day, month, year } = todayInParis.value
  return `${padNumber(day)}/${padNumber(month)}/${year}`
})

const attemptsLeft = computed(() => QUIZ_MAX_ATTEMPTS - guessIds.value.length)

interface JudgedGuess {
  entry: PokedexEntry
  verdict: QuizVerdict
  detailKey: string
}

function verdictDetailKey(guessEntry: PokedexEntry, answerEntry: PokedexEntry) {
  if (guessEntry.id === answerEntry.id) return 'quiz.verdictRight'
  const sharesType = guessEntry.types.some((type) => answerEntry.types.includes(type))
  const sharesGeneration = generationIndexOf(guessEntry.id) === generationIndexOf(answerEntry.id)
  if (sharesType && sharesGeneration) return 'quiz.verdictTypeAndGeneration'
  if (sharesType) return 'quiz.verdictType'
  return sharesGeneration ? 'quiz.verdictGeneration' : 'quiz.verdictWrong'
}

const judgedGuesses = computed<JudgedGuess[]>(() => {
  const answerEntry = answer.value
  if (!answerEntry) return []
  return guessIds.value.flatMap((id) => {
    const entry = entriesById.value.get(id)
    return entry
      ? [{ entry, verdict: judgeQuizGuess(entry, answerEntry), detailKey: verdictDetailKey(entry, answerEntry) }]
      : []
  })
})

const VERDICT_ICONS: Record<QuizVerdict, string> = {
  right: 'lucide:circle-check',
  close: 'lucide:circle-dot',
  wrong: 'lucide:circle-x',
}

const latestAnnouncement = computed(() => {
  const latest = judgedGuesses.value.at(-1)
  return latest ? `${latest.entry.name} : ${t(latest.detailKey)}` : ''
})

// One more hint after each wrong guess, from the vaguest to the most telling.
const hints = computed(() => {
  const answerEntry = answer.value
  if (!answerEntry) return []
  const generation = GENERATIONS[generationIndexOf(answerEntry.id)]!
  const nameCharacters = [...answerEntry.name]
  return [
    t('quiz.hintGeneration', { roman: generation.roman, region: t(`regions.${generation.region}`) }),
    t('quiz.hintTypes', { types: answerEntry.types.map((type) => t(`types.${type}`)).join(' / ') }),
    'cry',
    t('quiz.hintFirstLetter', { letter: nameCharacters[0]!.toLocaleUpperCase(LOCALE_TAGS[locale.value]) }),
    t('quiz.hintLength', { count: nameCharacters.length }),
  ]
})
const shownHints = computed(() => hints.value.slice(0, guessIds.value.length))

function playCry() {
  new Audio(cryUrl(answerId.value)).play().catch(() => {})
}

function submitGuess(pokemonId: number) {
  const isFirstGuessOfTheDay = guessIds.value.length === 0
  guess(pokemonId)
  if (isFirstGuessOfTheDay) trackEvent('quiz-play')
  if (isSolved.value && pokemonId === answerId.value) trackEvent('quiz-solve')
  if (isFinished.value) {
    recordDiscovery(answerId.value)
    void reminder.markPlayedToday()
  }
}

function shareResult() {
  const grid = quizVerdictGrid(judgedGuesses.value.map((judged) => judged.verdict))
  const score = isSolved.value ? guessIds.value.length : 'X'
  const lines = [t('quiz.shareTitle', { date: formattedDay.value }), `${grid} ${score}/${QUIZ_MAX_ATTEMPTS}`]
  if (streak.value > 0) lines.push(`🔥 ${t('quiz.shareStreak', { count: streak.value }, streak.value)}`)
  shareLink({
    text: lines.join('\n'),
    url: absoluteUrl(localePath('/qui-est-ce')),
    copiedMessage: t('quiz.shareCopied'),
    trackedEvent: 'quiz-share',
  })
}

usePageSeo({
  title: () => t('quiz.seoTitle'),
  description: () => t('quiz.seoDescription'),
})
</script>

<template>
  <div class="quiz">
    <div class="hero quiz__hero">
      <h1>{{ t('quiz.title') }}</h1>
      <p class="lead">{{ t('quiz.lead', { max: QUIZ_MAX_ATTEMPTS }) }}</p>
      <p class="quiz__day">
        <Icon name="lucide:calendar-days" aria-hidden="true" /> {{ t('quiz.day', { date: formattedDay }) }}
      </p>
    </div>

    <QuizSilhouette :pokemon-id="answerId" :revealed="isLoaded && isFinished" :name="answer?.name" />

    <p class="visually-hidden" role="status">{{ latestAnnouncement }}</p>

    <section v-if="isLoaded && isFinished && answer" class="quiz__result" aria-labelledby="quiz-result-title">
      <h2 id="quiz-result-title">
        {{ t(isSolved ? 'quiz.solvedTitle' : 'quiz.failedTitle', { name: answer.name }) }}
      </h2>
      <p>
        {{ isSolved ? t('quiz.solvedText', { count: guessIds.length }, guessIds.length) : t('quiz.failedText') }}
      </p>
      <dl class="quiz__stats" :aria-label="t('quiz.statsLabel')">
        <div>
          <dt>{{ t('quiz.streak') }}</dt>
          <dd>{{ streak }}</dd>
        </div>
        <div>
          <dt>{{ t('quiz.bestStreak') }}</dt>
          <dd>{{ record.bestStreak }}</dd>
        </div>
        <div>
          <dt>{{ t('quiz.solvedCount') }}</dt>
          <dd>{{ record.solvedCount }}</dd>
        </div>
        <div>
          <dt>{{ t('quiz.fewestAttempts') }}</dt>
          <dd>{{ record.fewestAttempts ? `${record.fewestAttempts}/${QUIZ_MAX_ATTEMPTS}` : '–' }}</dd>
        </div>
      </dl>
      <div class="quiz__actions">
        <button class="btn btn--primary" type="button" @click="shareResult">
          <Icon name="lucide:share-2" aria-hidden="true" /> {{ t('quiz.share') }}
        </button>
        <NuxtLinkLocale class="btn btn--ghost" :to="pokemonPath(answer)">
          {{ t('quiz.seePokemon', { name: answer.name }) }}
        </NuxtLinkLocale>
      </div>
      <div class="quiz__next">
        <p>{{ t('quiz.comeBack') }}</p>
        <button
          v-if="reminder.isAvailable.value"
          :class="reminder.isOn.value ? 'text-link' : 'btn btn--ghost btn--sm'"
          type="button"
          :disabled="reminder.isBusy.value"
          @click="toggleReminder"
        >
          <Icon :name="reminder.isOn.value ? 'lucide:bell-off' : 'lucide:bell-ring'" aria-hidden="true" />
          {{ t(reminder.isOn.value ? 'quiz.stopReminder' : 'quiz.remindMe') }}
        </button>
      </div>
    </section>

    <div v-else-if="isLoaded && entries" class="quiz__play">
      <p class="quiz__attempts">{{ t('quiz.attemptsLeft', { count: attemptsLeft }, attemptsLeft) }}</p>
      <QuizGuessForm :entries="entries" :guessed-ids="guessIds" @guess="submitGuess" />
      <div v-if="shownHints.length" class="quiz__hints">
        <h2>{{ t('quiz.hintsTitle') }}</h2>
        <ol>
          <li v-for="hint in shownHints" :key="hint">
            <button v-if="hint === 'cry'" class="text-link quiz__cry" type="button" @click="playCry">
              <Icon name="lucide:volume-2" aria-hidden="true" /> {{ t('quiz.hintCry') }}
            </button>
            <template v-else>{{ hint }}</template>
          </li>
        </ol>
      </div>
      <p v-else class="field-hint">{{ t('quiz.hintsNext') }}</p>
    </div>

    <div v-else-if="entriesError" class="result-error" role="alert">
      <Icon name="lucide:wifi-off" aria-hidden="true" />
      <p>{{ t('quiz.loadError') }}</p>
      <button class="btn btn--ghost btn--sm" type="button" @click="retryEntries()">{{ t('common.retry') }}</button>
    </div>

    <section v-if="judgedGuesses.length" class="quiz__guesses" aria-labelledby="quiz-guesses-title">
      <h2 id="quiz-guesses-title">{{ t('quiz.guessesTitle') }}</h2>
      <ol>
        <li
          v-for="judged in judgedGuesses"
          :key="judged.entry.id"
          :class="`quiz__guess quiz__guess--${judged.verdict}`"
        >
          <img :src="spriteUrl(judged.entry.id)" alt="" width="40" height="40" loading="lazy" />
          <span class="quiz__guess-name">{{ judged.entry.name }}</span>
          <span class="quiz__verdict"
            ><Icon :name="VERDICT_ICONS[judged.verdict]" aria-hidden="true" /> {{ t(judged.detailKey) }}</span
          >
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped lang="scss" src="./qui-est-ce.scss" />
