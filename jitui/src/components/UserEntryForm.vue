<script setup lang="ts">
import { ref, Ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import User from '@src/interfaces/user';
import UserService from '@src/services/user_service';
import InputValidator from '@src/helpers/input_validator';

const emits = defineEmits(['user-set-success']);

const { t } = useI18n({ useScope: 'global' });
const userFromServer: Ref<User | null> = ref(null);
const nameField = ref('');
const introField = ref('');

const nameError = ref(false);
const introError = ref(false);

onMounted(async () => {
  userFromServer.value = await UserService.getExistingUser();

  if (userFromServer.value) {
    nameField.value = userFromServer.value.username;
    introField.value = userFromServer.value.intro;
  }
});

const submitForm = async () => {
  nameError.value = !InputValidator.isNameValid(nameField.value);
  introError.value = !InputValidator.isIntroValid(introField.value);

  if (nameError.value || introError.value) {
    return;
  }

  const user: User = {
    username: nameField.value,
    intro: introField.value,
    id: userFromServer.value?.id || null,
  };

  try {
    const addedUser: User = await UserService.addUserToServer(user);
    emits('user-set-success', addedUser);
  } catch (error) {
    console.error(`There was an error adding the user to the server: ${error}`);
  }
};
</script>

<template>
  <div class="mx-auto w-full max-w-lg">
    <div
      v-if="userFromServer"
      role="alert"
      class="mb-4 rounded-md bg-green-100 p-3 text-sm text-green-800 shadow-sm sm:text-base dark:bg-green-900/40 dark:text-green-200"
    >
      {{ t('userFormDataFound') }}
    </div>
    <form class="space-y-5 rounded-lg bg-white p-5 shadow-sm sm:p-6 dark:bg-slate-800" @submit.prevent="submitForm">
      <div>
        <label for="name" class="mb-1.5 block font-semibold">
          {{ t('userFormName') }}
        </label>
        <input
          id="name"
          v-model="nameField"
          :class="{ 'border-red-500 ring-1 ring-red-500': nameError }"
          type="text"
          autofocus
          required
          class="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900"
        />
        <span v-if="nameError" role="alert" class="mt-1 block text-sm text-red-600 dark:text-red-400">
          {{ $t('userFormNameError') }}
        </span>
      </div>

      <div>
        <label for="intro" class="mb-1.5 block font-semibold">
          {{ t('userFormIntro') }}
        </label>
        <textarea
          id="intro"
          v-model="introField"
          :class="{ 'border-red-500 ring-1 ring-red-500': introError }"
          required
          rows="4"
          class="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900"
        ></textarea>
        <span v-if="introError" role="alert" class="mt-1 block text-sm text-red-600 dark:text-red-400">
          {{ $t('userFormIntroError') }}
        </span>
      </div>

      <button
        type="submit"
        class="w-full rounded-md bg-blue-600 px-4 py-2.5 font-bold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-auto"
      >
        {{ t('userFormEnter') }}
      </button>
    </form>
  </div>
</template>
