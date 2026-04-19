<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useScriptTag } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import type Jitsi from 'jitsi-meet';
import playSound from '@src/helpers/sound_player';
import connectedSound from '@src/assets/connected.mp3';

const { t } = useI18n({ useScope: 'global' });
const JITSI_API_URL = import.meta.env.VITE_JITSI_INSTANCE;

const props = defineProps<{
  room: string;
  displayName: string;
}>();

const containerRef = ref<HTMLDivElement | null>(null);
let jitsiAPI: Jitsi.JitsiMeetExternalAPI | undefined;

const hasJitsiGlobal = () =>
  typeof window !== 'undefined' &&
  typeof (window as unknown as { JitsiMeetExternalAPI?: unknown }).JitsiMeetExternalAPI ===
    'function';

const embed = () => {
  if (!containerRef.value) return;
  const options = {
    roomName: props.room,
    configOverwrite: {
      prejoinPageEnabled: false,
      disableDeepLinking: true,
      startWithVideoMuted: true,
      startWithAudioMuted: false,
      startAudioOnly: false,
      disableVideoBackground: true,
      defaultRemoteDisplayName: 'JitChat',
      videoQualityLabelDisabled: true,
      showChromeExtensionBanner: false,
      showBrandWatermark: false,
      showJitsiWatermark: false,
      hideDeepLinkingLogo: true,
      showPoweredBy: false,
    },
    interfaceConfigOverwrite: {
      TOOLBAR_BUTTONS: [
        'microphone',
        'closedcaptions',
        'desktop',
        'chat',
        'settings',
        'raisehand',
      ],
    },
    width: '100%',
    height: '100%',
    userInfo: { displayName: props.displayName },
    parentNode: containerRef.value,
  };
  jitsiAPI = new (window as any).JitsiMeetExternalAPI(
    JITSI_API_URL.replace('https://', ''),
    options,
  );

  const iframe = jitsiAPI?.getIFrame?.() as HTMLIFrameElement | undefined;
  if (iframe && !iframe.title) {
    iframe.title = t('jitsiIframeTitleLobby');
  }

  jitsiAPI?.addListener('videoConferenceJoined', () => {
    playSound(connectedSound);
  });
};

useScriptTag(`${JITSI_API_URL}/external_api.js`, () => {
  embed();
});

onMounted(() => {
  if (hasJitsiGlobal() && !jitsiAPI) {
    embed();
  }
});

onBeforeUnmount(() => {
  jitsiAPI?.dispose();
  jitsiAPI = undefined;
});
</script>

<template>
  <div
    ref="containerRef"
    class="relative h-[50vh] min-h-[320px] w-full overflow-hidden rounded-lg bg-black sm:h-[55vh]"
  ></div>
</template>
