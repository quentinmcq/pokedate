<script setup lang="ts">
const absoluteUrl = useAbsoluteUrl()
const { t } = useLocaleTools()
const localePath = useLocalePath()
const { resetAccent } = usePageAccent()
const { monthTitle, birthdayLabel, birthdayLink } = useBirthdayLabels()
resetAccent()

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)

usePageSeo({
  title: () => t('birthday.indexSeoTitle'),
  description: () => t('birthday.indexSeoDescription'),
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
    ],
  },
})
</script>

<template>
  <div>
    <div class="hero">
      <h1>{{ t('birthday.indexTitle') }}</h1>
      <i18n-t keypath="birthday.indexLead" tag="p" class="lead" scope="global">
        <template #test
          ><NuxtLinkLocale to="/" class="text-link">{{ t('birthday.indexTest') }}</NuxtLinkLocale></template
        >
      </i18n-t>
    </div>

    <div class="birthday-months">
      <section v-for="month in MONTHS" :key="month" class="birthday-month" :aria-labelledby="`month-${month}`">
        <h2 :id="`month-${month}`">{{ monthTitle(month) }}</h2>
        <ul class="birthday-month__days">
          <li v-for="birthday in birthdaysOfMonth(month)" :key="birthday.day">
            <NuxtLink :to="birthdayLink(birthday)"
              ><span aria-hidden="true">{{ birthday.day }}</span
              ><span class="visually-hidden">{{ birthdayLabel(birthday) }}</span></NuxtLink
            >
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss" src="./index.scss" />
