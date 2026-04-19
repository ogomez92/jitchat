<template>
  <div class="relative mx-auto w-full max-w-xl rounded-lg bg-blue-100 p-5 text-blue-900 shadow-sm sm:p-6 dark:bg-blue-900/40 dark:text-blue-100">
    <p role="alert" class="pr-16 text-base sm:text-lg">{{ statusMessage }}</p>
    <button
      ref="cancelButton"
      class="absolute right-3 top-3 rounded-md px-3 py-1.5 text-sm font-semibold text-blue-900 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-blue-100 dark:hover:bg-blue-900"
      @click="cancel"
      @keydown.esc.prevent="cancel"
    >
      {{ t('cancelButton') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
const cancelButton = ref<HTMLButtonElement | null>(null);

const { t } = useI18n({ useScope: 'global' });

defineProps({
  statusMessage: {
    type: String,
    required: true,
  },
});
onMounted(() => {
  cancelButton.value?.focus();
});
const cancel = () => window.location.reload();
</script>
