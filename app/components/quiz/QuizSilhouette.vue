<script setup lang="ts">
const props = defineProps<{ pokemonId: number; revealed: boolean; name?: string }>()
const { t } = useLocaleTools()

const altText = computed(() => (props.revealed && props.name ? props.name : t('quiz.silhouetteAlt')))
</script>

<template>
  <div class="quiz-silhouette" :class="{ 'quiz-silhouette--revealed': revealed }">
    <div class="quiz-silhouette__halo" aria-hidden="true" />
    <img
      class="quiz-silhouette__image"
      :src="artworkUrl(pokemonId)"
      :alt="altText"
      width="280"
      height="280"
      fetchpriority="high"
      decoding="async"
      draggable="false"
    />
  </div>
</template>

<style scoped lang="scss" src="./QuizSilhouette.scss" />
