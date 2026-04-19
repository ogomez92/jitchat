<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });

const props = defineProps<{ expiry: number }>();
const emits = defineEmits<{ (e: 'back'): void }>();

const backButton = ref<HTMLButtonElement | null>(null);
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  backButton.value?.focus();
  timer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

const remainingMs = computed(() => Math.max(0, props.expiry - now.value));
const remainingLabel = computed(() => {
  const total = Math.ceil(remainingMs.value / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(minutes)}:${pad(seconds)}`;
});
</script>

<template>
  <section
    role="alert"
    aria-live="assertive"
    class="mx-auto w-full max-w-xl rounded-lg bg-red-100 p-6 shadow-sm dark:bg-red-900/40"
  >
    <h2 class="mb-3 text-2xl font-bold text-red-800 sm:text-3xl dark:text-red-100">
      {{ t('bannedTitle') }}
    </h2>
    <p class="mb-4 text-base text-red-900 sm:text-lg dark:text-red-100">
      {{ t('bannedExplanation') }}
    </p>
    <p class="mb-6 text-base font-semibold text-red-900 dark:text-red-100">
      {{ t('bannedRetryIn', { time: remainingLabel }) }}
    </p>
    <button
      ref="backButton"
      type="button"
      class="rounded-md bg-red-700 px-5 py-2.5 font-bold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
      @click="emits('back')"
    >
      {{ t('bannedBackButton') }}
    </button>
  </section>
</template>
