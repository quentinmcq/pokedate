<script setup lang="ts">
import type { DateFieldValue } from '#shared/types/pokemon'
import type { DateFieldKey } from '#shared/utils/date'
import type { Message } from '#shared/utils/messages'

definePageMeta({ key: (route) => route.path })

const route = useRoute()
const absoluteUrl = useAbsoluteUrl()
const { t, locale } = useLocaleTools()
const localePath = useLocalePath()
const setI18nParams = useSetI18nParams()
const { resetAccent } = usePageAccent()
const { birthdayLabel, birthdayLink } = useBirthdayLabels()
const trackEvent = useTrackEvent()
resetAccent()

const birthday = parseBirthdaySlug(route.params.slug)
if (!birthday) throw createError({ statusCode: 404, message: t('birthday.notFound'), fatal: import.meta.client })

const canonicalPath = birthdayLink(birthday)
if (route.path !== canonicalPath) await navigateTo({ path: canonicalPath, query: route.query }, { redirectCode: 301 })

const otherLocale = locale.value === 'fr' ? 'en' : 'fr'
setI18nParams({ [otherLocale]: { slug: birthdaySlug(birthday, otherLocale) } })

const { data } = await useBirthYearPokemon(birthday)
const birthYears = computed(() => data.value ?? [])

const date = birthdayLabel(birthday)
const neighbours = neighbouringBirthdays(birthday)
// The day and month digits are the same whatever the birth year: the first number of the table gives them.
const numberDigits = computed(() => {
  const [firstRow] = birthYears.value
  return firstRow ? dateDigitsForPokemon(firstRow.pokemon.id) : null
})

const dateInput = ref<DateFieldValue>({ day: padNumber(birthday.day), month: padNumber(birthday.month), year: '' })
const formError = ref<Message | null>(null)
const invalidDatePart = ref<DateFieldKey | null>(null)
const dateField = useTemplateRef('dateField')

// A valid date leaves the browser to submit the form: the home page then opens on the Pokémon, reveal included.
function submitDate(event: SubmitEvent) {
  const parsed = parseDateFieldValue(dateInput.value)
  if (parsed.ok) {
    trackEvent('reveal', { pokemonId: pokemonIdFromDate(parsed.date), shiny: isShinyDate(parsed.date) })
    return
  }
  event.preventDefault()
  formError.value = parsed.error
  invalidDatePart.value = parsed.invalidPart
  dateField.value?.focusInvalidPart(parsed.invalidPart)
}

const DESCRIBED_POKEMON_COUNT = 3

usePageSeo({
  title: t('birthday.title', { date }),
  description: () =>
    t('birthday.seoDescription', {
      date,
      names: birthYears.value
        .slice(0, DESCRIBED_POKEMON_COUNT)
        .map((row) => row.pokemon.name)
        .join(', '),
      count: birthYears.value.length,
    }),
  structuredData: {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('pokemonPage.home'), item: absoluteUrl(localePath('/')) },
      {
        '@type': 'ListItem',
        position: 2,
        name: t('birthday.breadcrumb'),
        item: absoluteUrl(localePath(BIRTHDAYS_PAGE)),
      },
      { '@type': 'ListItem', position: 3, name: date, item: absoluteUrl(canonicalPath) },
    ],
  },
})
</script>

<template>
  <div>
    <nav class="breadcrumb" :aria-label="t('pokemonPage.breadcrumb')">
      <ol>
        <li>
          <NuxtLinkLocale to="/">{{ t('pokemonPage.home') }}</NuxtLinkLocale>
        </li>
        <li>
          <NuxtLinkLocale :to="BIRTHDAYS_PAGE">{{ t('birthday.breadcrumb') }}</NuxtLinkLocale>
        </li>
        <li aria-current="page">{{ date }}</li>
      </ol>
    </nav>

    <div class="birthday-intro">
      <h1>{{ t('birthday.title', { date }) }}</h1>
      <p v-if="numberDigits" class="lead">
        {{
          t('birthday.intro', {
            date,
            dayDigit: numberDigits.day,
            monthDigit: numberDigits.month,
            pattern: `${numberDigits.day}${numberDigits.month}x`,
          })
        }}
        <template v-if="numberDigits.day === 0 && numberDigits.month === 0">{{ t('birthday.thousandNote') }}</template>
      </p>
      <p v-if="isLeapDay(birthday)" class="birthday-note">
        <Icon name="lucide:calendar-x" aria-hidden="true" />
        <span>{{ t('birthday.leapDayNote', { date, count: birthYears.length }) }}</span>
      </p>
      <p v-if="isMirrorBirthday(birthday)" class="birthday-note">
        <Icon name="lucide:moon-star" aria-hidden="true" />
        <span>{{ t('birthday.mirrorNote', { date }) }}</span>
      </p>
    </div>

    <section class="birth-years" aria-labelledby="birth-years-title">
      <h2 id="birth-years-title">{{ t('birthday.tableTitle') }}</h2>
      <ol class="birth-years__list">
        <li v-for="row in birthYears" :key="row.yearDigit" class="birth-year">
          <div class="birth-year__years">
            <h3>{{ t('birthday.yearEnding', { digit: row.yearDigit }) }}</h3>
            <p>{{ row.exampleYears.join(', ') }}…</p>
          </div>
          <div class="birth-year__pokemon">
            <NuxtLinkLocale class="birth-year__link" :to="pokemonPath(row.pokemon)">
              <img :src="spriteUrl(row.pokemon.id)" alt="" width="64" height="64" loading="lazy" decoding="async" />
              <span class="birth-year__name">
                <b>{{ row.pokemon.name }}</b>
                <span class="birth-year__number">{{ t('card.number', { number: padNumber(row.pokemon.id, 3) }) }}</span>
              </span>
            </NuxtLinkLocale>
            <span class="chip-list">
              <TypeChip v-for="type in row.pokemon.types" :key="type" :type="type" small />
            </span>
          </div>
          <p v-if="row.bonusPokemon.length" class="birth-year__bonus">
            <Icon name="lucide:moon-star" aria-hidden="true" />
            <span
              >{{ t('birthday.bonus') }}
              <template v-for="(bonus, index) in row.bonusPokemon" :key="bonus.year"
                ><template v-if="index > 0">, </template
                ><NuxtLinkLocale :to="pokemonPath(bonus.pokemon)">{{ bonus.pokemon.name }}</NuxtLinkLocale> ({{
                  bonus.year
                }})</template
              ></span
            >
          </p>
        </li>
      </ol>
    </section>

    <form
      class="birthday-form"
      :action="localePath('/')"
      method="get"
      autocomplete="off"
      novalidate
      aria-labelledby="birthday-form-title"
      @submit="submitDate"
    >
      <h2 id="birthday-form-title">{{ t('birthday.formTitle') }}</h2>
      <p>{{ t('birthday.formLead') }}</p>
      <DateField
        ref="dateField"
        v-model="dateInput"
        :legend="t('home.dateLegend')"
        error-id="birthday-date-error"
        :invalid-part="invalidDatePart"
        :field-names="HOME_DATE_FIELD_NAMES"
      />
      <p id="birthday-date-error" class="field-error" role="alert">
        {{ formError ? t(formError.key, formError.params ?? {}) : '' }}
      </p>
      <button class="btn btn--primary" type="submit">{{ t('home.reveal') }}</button>
    </form>

    <nav class="birthday-pager" :aria-label="t('birthday.neighbours')">
      <NuxtLink :to="birthdayLink(neighbours.previous)" rel="prev">
        <Icon name="lucide:arrow-left" aria-hidden="true" /> {{ birthdayLabel(neighbours.previous) }}
      </NuxtLink>
      <NuxtLinkLocale class="birthday-pager__all" :to="BIRTHDAYS_PAGE">{{ t('birthday.allBirthdays') }}</NuxtLinkLocale>
      <NuxtLink :to="birthdayLink(neighbours.next)" rel="next">
        {{ birthdayLabel(neighbours.next) }} <Icon name="lucide:arrow-right" aria-hidden="true" />
      </NuxtLink>
    </nav>
  </div>
</template>

<style scoped lang="scss" src="./[slug].scss" />
