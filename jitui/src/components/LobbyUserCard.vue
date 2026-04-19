<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });

const props = defineProps<{
  id: string;
  username: string;
  intro: string;
  voted: boolean;
  disabled?: boolean;
}>();

const emits = defineEmits<{ (e: 'vote', id: string): void }>();

const buttonLabel = computed(() =>
  props.voted ? t('lobbyVoteBanButtonVoted') : t('lobbyVoteBanButton'),
);
</script>

<template>
  <article
    class="flex h-full flex-col justify-between rounded-lg bg-white p-4 shadow-sm sm:p-5 dark:bg-slate-800"
  >
    <header class="mb-3">
      <h3 class="text-lg font-bold sm:text-xl">{{ username }}</h3>
    </header>
    <section class="mb-4 flex-1">
      <h4 class="sr-only">{{ t('lobbyCardIntroHeading') }}</h4>
      <p class="whitespace-pre-wrap break-words text-sm leading-relaxed sm:text-base">
        {{ intro }}
      </p>
    </section>
    <button
      type="button"
      :aria-pressed="voted"
      :aria-label="t('lobbyVoteBanAriaLabel', { name: username })"
      :disabled="disabled"
      class="w-full rounded-md border border-red-500 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 aria-pressed:bg-red-600 aria-pressed:text-white aria-pressed:hover:bg-red-700 dark:text-red-300 dark:hover:bg-red-900/30 dark:aria-pressed:bg-red-600 dark:aria-pressed:text-white"
      @click="emits('vote', id)"
    >
      {{ buttonLabel }}
    </button>
  </article>
</template>
