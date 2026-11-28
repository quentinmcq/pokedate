<script setup lang="ts">
import type { PokedexEntry } from '#shared/types/pokemon'
import type { Message } from '#shared/utils/messages'

const props = defineProps<{ entries: PokedexEntry[]; guessedIds: number[] }>()
const emit = defineEmits<{ guess: [pokemonId: number] }>()
const { t } = useLocaleTools()

const SUGGESTION_COUNT = 5

const query = ref('')
const formError = ref<Message | null>(null)
const input = useTemplateRef('input')

const normalizedQuery = computed(() => normalizeSearchText(query.value))

// Names starting with the typed letters first, then those containing them.
const suggestions = computed(() => {
  if (!normalizedQuery.value) return []
  const candidates = props.entries.filter((entry) => !props.guessedIds.includes(entry.id))
  const withName = (matches: (name: string) => boolean) =>
    candidates.filter((entry) => matches(normalizeSearchText(entry.name)))
  const startingWith = withName((name) => name.startsWith(normalizedQuery.value))
  const containing = withName((name) => !name.startsWith(normalizedQuery.value) && name.includes(normalizedQuery.value))
  return [...startingWith, ...containing].slice(0, SUGGESTION_COUNT)
})

function submitEntry(entry: PokedexEntry) {
  if (props.guessedIds.includes(entry.id)) {
    formError.value = { key: 'quiz.alreadyGuessed', params: { name: entry.name } }
    return
  }
  formError.value = null
  query.value = ''
  emit('guess', entry.id)
  input.value?.focus()
}

function submitTypedName() {
  const exactMatch = props.entries.find((entry) => normalizeSearchText(entry.name) === normalizedQuery.value)
  const entry = exactMatch ?? (suggestions.value.length === 1 ? suggestions.value[0] : undefined)
  if (entry) return submitEntry(entry)
  formError.value = { key: 'quiz.unknownName' }
}

watch(query, () => (formError.value = null))
</script>

<template>
  <form class="quiz-guess" autocomplete="off" novalidate @submit.prevent="submitTypedName">
    <label class="visually-hidden" for="quiz-guess-input">{{ t('quiz.guessLabel') }}</label>
    <div class="quiz-guess__row">
      <input
        id="quiz-guess-input"
        ref="input"
        v-model="query"
        class="text-input quiz-guess__input"
        type="text"
        :placeholder="t('quiz.guessPlaceholder')"
        aria-describedby="quiz-guess-error"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="done"
      />
      <button class="btn btn--primary btn--sm" type="submit">{{ t('quiz.submit') }}</button>
    </div>
    <p id="quiz-guess-error" class="field-error" role="alert">
      {{ formError ? t(formError.key, formError.params ?? {}) : '' }}
    </p>
    <ul v-if="suggestions.length" class="quiz-guess__suggestions" :aria-label="t('quiz.suggestionsLabel')">
      <li v-for="entry in suggestions" :key="entry.id">
        <button class="quiz-guess__suggestion" type="button" @click="submitEntry(entry)">
          <img :src="spriteUrl(entry.id)" alt="" width="40" height="40" loading="lazy" />
          {{ entry.name }}
        </button>
      </li>
    </ul>
  </form>
</template>

<style scoped lang="scss" src="./QuizGuessForm.scss" />
