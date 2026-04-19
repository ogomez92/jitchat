<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import StorageService from '@src/services/storage_service';
import StorageKey from '@src/enums/storage_key';
import StateManager from '@src/managers/state_manager';

const { t } = useI18n({ useScope: 'global' });

const hideDisclaimer = () => {
  StorageService.setKey(StorageKey.DISCLAIMER_SHOW_DATE, new Date().getTime().toString());
  StateManager.disclaimerShouldShow = false;
};
</script>

<template>
  <section class="mx-auto w-full max-w-2xl rounded-lg bg-white p-5 shadow-sm sm:p-8 dark:bg-slate-800">
    <h1
      role="alert"
      class="mb-4 text-2xl font-bold sm:text-3xl md:text-4xl"
    >
      {{ t('disclaimerTitle') }}
    </h1>

    <div class="space-y-4 text-base leading-relaxed sm:text-lg">
      <p>{{ t('disclaimerParagraph1') }}</p>
      <p>{{ t('disclaimerParagraph2') }}</p>
      <ul class="list-disc space-y-2 pl-6">
        <li>{{ t('disclaimerListItem1') }}</li>
        <li>{{ t('disclaimerListItem2') }}</li>
        <li>{{ t('disclaimerListItem3') }}</li>
        <li>{{ t('disclaimerListItem4') }}</li>
      </ul>
      <p>{{ t('disclaimerParagraph3') }}</p>
    </div>

    <section class="mt-6" aria-labelledby="disclaimer-lobby-heading">
      <h2 id="disclaimer-lobby-heading" class="mb-2 text-xl font-bold sm:text-2xl">
        {{ t('disclaimerLobbyHeading') }}
      </h2>
      <div class="space-y-4 text-base leading-relaxed sm:text-lg">
        <p>{{ t('disclaimerLobbyParagraph') }}</p>
        <p>{{ t('disclaimerLobbyVotingParagraph') }}</p>
      </div>
    </section>

    <button
      class="mt-6 w-full rounded-md bg-blue-600 px-6 py-3 text-base font-bold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-auto"
      @click="hideDisclaimer()"
    >
      {{ t('disclaimerContinueButton') }}
    </button>
  </section>
</template>
