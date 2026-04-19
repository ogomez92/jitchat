<script setup lang="ts">
import playSound from '@src/helpers/sound_player';
import errorSound from '@src/assets/error.mp3';
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });

defineProps({
  errorMessage: {
    type: String,
    required: true,
  },
});

const errorOKButton = ref<HTMLButtonElement | null>(null);
onMounted(() => {
  playSound(errorSound);
  errorOKButton.value?.focus();
});
function reloadPage() {
  window.location.reload();
}
</script>

<template>
  <div
    role="alert"
    class="relative mx-auto w-full max-w-xl rounded-md border border-red-400 bg-red-100 px-4 py-3 pr-16 text-red-800 dark:border-red-700 dark:bg-red-900/40 dark:text-red-100"
  >
    <strong class="font-bold">{{ t('errorLabel') }} </strong>
    <span class="block sm:inline">{{ errorMessage }}</span>
    <button
      ref="errorOKButton"
      class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-3 py-1.5 font-semibold hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500 dark:hover:bg-red-900"
      @click="reloadPage"
    >
      OK
    </button>
  </div>
</template>
