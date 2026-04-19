<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import playSound from '@src/helpers/sound_player';
import IncomingInvitationSound from '@src/assets/invitation.mp3';

const emits = defineEmits(['accept', 'decline']);

const { t } = useI18n({ useScope: 'global' });
const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  intro: {
    type: String,
    required: true,
  },
});

const invitationTextarea = ref<HTMLTextAreaElement | null>(null);
const invitationText = ref(
  `${t('invitationCardTitleWithName')} ${props.name}\n\n${props.intro}\n\n${t('invitationCardExplanation')}\n`,
);

onMounted(() => {
  playSound(IncomingInvitationSound);
  invitationTextarea.value?.focus();
  invitationTextarea.value?.setSelectionRange(0, 0);
});
</script>

<template>
  <div class="mx-auto w-full max-w-xl rounded-lg bg-white p-6 shadow-md sm:p-8 dark:bg-slate-800">
    <h2 role="alert" class="mb-4 text-center text-2xl font-bold sm:text-3xl md:text-4xl">
      {{ `${t('invitationCardTitleWithName')} ${props.name}` }}
    </h2>
    <form>
      <div class="mb-4">
        <label class="mb-2 block font-bold" for="invitationCardTextarea">
          {{ t('invitationCardTextareaLabel') }}
        </label>
        <textarea
          id="invitationCardTextarea"
          ref="invitationTextarea"
          v-model="invitationText"
          class="w-full rounded-md border border-slate-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900"
          :name="t('invitationCardTitleWithName')"
          rows="4"
          autofocus
        ></textarea>
      </div>
      <div class="flex flex-col justify-center gap-3 sm:flex-row">
        <button
          type="button"
          class="rounded-md bg-green-600 px-5 py-2.5 font-bold text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          @click="emits('accept')"
        >
          {{ t('invitationCardButtonYes') }}
        </button>
        <button
          type="button"
          class="rounded-md border border-slate-400 px-5 py-2.5 font-bold hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:hover:bg-slate-700"
          @click="emits('decline')"
        >
          {{ t('invitationCardButtonNo') }}
        </button>
      </div>
    </form>
  </div>
</template>
