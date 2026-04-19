<script setup lang="ts">
import ErrorAlert from '@src/components/ErrorAlert.vue';
import state_manager from '@src/managers/state_manager';
import { ref, Ref, onMounted, onBeforeUnmount } from 'vue';
import EventManager from '@src/managers/event_manager';
import WaitingDialog from '@src/components/WaitingDialog.vue';
import InvitationCard from '@src/components/InvitationCard.vue';
import { useI18n } from 'vue-i18n';
import Invitation from '@src/interfaces/invitation';
import User from '@src/interfaces/user';
import playSound from '@src/helpers/sound_player';
import InvitationExpiredSound from '@src/assets/invitation_expired.mp3';
import talkTimeSound from '@src/assets/connect.mp3';
import JitchatAPIService from '@src/services/jitchat_api_service';

const { t } = useI18n({ useScope: 'global' });
const emits = defineEmits<{
  (e: 'talk', roomID: string): void;
  (e: 'join-lobby'): void;
}>();

let eventManager: EventManager;

const waitingDialogMessage = ref(t('waitingForInvitations'));
const receivedInvitation: Ref<Invitation | null> = ref(null);
const otherUser: Ref<User | null> = ref(null);

const props = defineProps({
  userId: {
    type: String,
    required: true,
  },
});

onMounted(async () => {
  eventManager = new EventManager(props.userId);
  eventManager.setInvitationReceivedCallback((invitation) => {
    const theOtherUser = invitation.users.find((user) => user.id !== props.userId);

    if (!theOtherUser) {
      state_manager.errorMessage = `Received invitation with the wrong format, can't find user: ${receivedInvitation.value}`;
      return;
    }
    otherUser.value = theOtherUser;
    receivedInvitation.value = invitation;
  });

  eventManager.setInvitationExpiredCallback(() => {
    playSound(InvitationExpiredSound);
    otherUser.value = null;
    receivedInvitation.value = null;
    waitingDialogMessage.value = t('waitingForInvitations');
  });

  eventManager.setTalkTimeCallback((roomID: string) => {
    playSound(talkTimeSound);
    emits('talk', roomID);
  });

  eventManager.acceptInvitations();
});

onBeforeUnmount(() => {
  eventManager?.close();
});

const acceptInvitation = () => {
  if (receivedInvitation.value) {
    JitchatAPIService.acceptInvitation(receivedInvitation.value.id, props.userId);
  }

  receivedInvitation.value = null;
  waitingDialogMessage.value = t('waitingForOtherUser');
};

const declineInvitation = () => {
  if (receivedInvitation.value) {
    JitchatAPIService.declineInvitation(receivedInvitation.value.id, props.userId);
  }

  receivedInvitation.value = null;
  waitingDialogMessage.value = t('waitingForInvitations');
};

const joinLobby = () => emits('join-lobby');
</script>

<template>
  <ErrorAlert
    v-if="state_manager.errorMessage"
    :error-message="$t('waitingRoomRegistrationError') + state_manager.errorMessage"
  />
  <section v-else-if="!receivedInvitation" aria-labelledby="waiting-heading" class="flex flex-col gap-4">
    <h2 id="waiting-heading" class="sr-only">{{ t('waitingRoomHeading') }}</h2>
    <WaitingDialog :status-message="waitingDialogMessage" />
    <div class="mx-auto w-full max-w-xl">
      <button
        type="button"
        class="w-full rounded-md border border-blue-600 px-4 py-2.5 text-base font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-900/30"
        @click="joinLobby"
      >
        {{ t('joinPublicLobbyButton') }}
      </button>
    </div>
  </section>
  <InvitationCard
    v-if="receivedInvitation && otherUser"
    :name="otherUser.username"
    :intro="otherUser.intro"
    @accept="acceptInvitation"
    @decline="declineInvitation"
  />
</template>
