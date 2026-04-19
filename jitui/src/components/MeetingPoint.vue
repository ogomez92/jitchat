<script setup lang="ts">
import { Ref, onBeforeUnmount, ref } from 'vue';
import { useScriptTag } from '@vueuse/core';
import type Jitsi from 'jitsi-meet';
import ErrorAlert from './ErrorAlert.vue';
import { useI18n } from 'vue-i18n';
import playSound from '@src/helpers/sound_player';
import connectedParticipantSound from '@src/assets/connected_participant.mp3';
import connectedSound from '@src/assets/connected.mp3';
import doorSlam from '@src/assets/doorslam.mp3';

const { t } = useI18n({ useScope: 'global' });

const JITSI_API_URL = import.meta.env.VITE_JITSI_INSTANCE;

const statusMessage = ref('');
const errorToShow = ref('');

const jitsiContainerRef: Ref<HTMLDivElement | null> = ref(null);

let jitsiAPI: Jitsi.JitsiMeetExternalAPI;

const props = defineProps({
  room: {
    type: String,
    required: true,
  },
});

useScriptTag(`${JITSI_API_URL}/external_api.js`, () => {
  embedJitsiWidget();
  registerEvents();
});

const registerEvents = () => {
  jitsiAPI.addListener('readyToClose', () => {
    setTimeout(() => window.location.reload(), 1500);
  });

  jitsiAPI.addListener('participantLeft', () => {
    playSound(doorSlam);
    setTimeout(() => window.location.reload(), 1500);
  });

  jitsiAPI.addListener('videoConferenceJoined', () => {
    playSound(connectedSound);
  });

  jitsiAPI.addListener('participantJoined', () => {
    statusMessage.value = t('readyToTalk');
    playSound(connectedParticipantSound);
  });
};

onBeforeUnmount(() => {
  removeJitsiWidget();
});

const embedJitsiWidget = () => {
  const options = {
    roomName: props.room,
    configOverwrite: {
      prejoinPageEnabled: false,
      disableDeepLinking: true,
      startWithVideoMuted: true,
      startWithAudioMuted: false,
      startAudioOnly: false,
      disableVideoBackground: true,
      DisableDominantSpeakerIndicator: true,
      defaultRemoteDisplayName: 'JitChat',
      videoQualityLabelDisabled: true,
      showChromeExtensionBanner: false,
      showBrandWatermark: false,
      showJitsiWatermark: false,
      disableJoinLeaveNotifications: true,
      disableFocusIndicator: true,
      disablePresenceStatus: true,
      hideDeepLinkingLogo: true,
      showPoweredBy: false,
    },
    interfaceConfigOverwrite: {
      TOOLBAR_BUTTONS: ['microphone', 'closedcaptions', 'desktop', 'hangup', 'chat', 'settings'],
    },
    width: '100%',
    height: '100%',
    userInfo: {
      displayName: 'My Name',
    },
    parentNode: jitsiContainerRef.value,
  };
  jitsiAPI = new (window as any).JitsiMeetExternalAPI(
    JITSI_API_URL.replace('https://', ''),
    options,
  );

  const iframe = (jitsiAPI as unknown as { getIFrame?: () => HTMLIFrameElement }).getIFrame?.();
  if (iframe && !iframe.title) {
    iframe.title = t('jitsiIframeTitlePrivate');
  }
};

const removeJitsiWidget = () => {
  if (jitsiAPI) jitsiAPI.dispose();
};
</script>

<template>
  <div class="fixed inset-0 z-10 flex flex-col bg-black">
    <div id="jitsiContainer" ref="jitsiContainerRef" class="relative h-full w-full flex-1"></div>
    <ErrorAlert v-if="errorToShow" :error-message="errorToShow" />
    <div
      v-if="statusMessage"
      role="alert"
      class="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-md bg-green-600 px-4 py-2 text-white shadow"
    >
      {{ statusMessage }}
    </div>
  </div>
</template>
