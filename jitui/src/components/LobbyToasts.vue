<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });

defineProps<{
  toasts: Array<{ id: number; message: string }>;
}>();
</script>

<template>
  <section
    class="pointer-events-none fixed right-4 top-4 z-30 flex w-[min(22rem,calc(100%-2rem))] flex-col gap-2"
    :aria-label="t('lobbyNotificationsRegion')"
  >
    <div
      role="log"
      aria-live="assertive"
      aria-atomic="false"
      class="flex flex-col gap-2"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto rounded-md bg-slate-900/90 px-4 py-2 text-sm text-white shadow-lg backdrop-blur dark:bg-slate-700/90"
      >
        {{ toast.message }}
      </div>
    </div>
  </section>
</template>
