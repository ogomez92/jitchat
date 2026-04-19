<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import LobbyEventManager, {
  type KickEventPayload,
  type VoteEventPayload,
} from '@src/managers/lobby_event_manager';
import JitchatAPIService from '@src/services/jitchat_api_service';
import LobbyUserCard from '@src/components/LobbyUserCard.vue';

interface LobbyParticipant {
  id: string;
  username: string;
  intro: string;
}
import LobbyToasts from '@src/components/LobbyToasts.vue';
import LobbyBannedScreen from '@src/components/LobbyBannedScreen.vue';
import LobbyJitsiEmbed from '@src/components/LobbyJitsiEmbed.vue';

const TOAST_DURATION_MS = 6000;

const { t } = useI18n({ useScope: 'global' });

const props = defineProps<{ userId: string; username: string }>();
const emits = defineEmits<{ (e: 'leave'): void }>();

const users = ref<LobbyParticipant[]>([]);
const myVotes = ref<Set<string>>(new Set());
const voteInFlight = ref<Set<string>>(new Set());
const bannedExpiry = ref<number | null>(null);
const roomName = ref<string | null>(null);
const toasts = ref<Array<{ id: number; message: string }>>([]);

let eventManager: LobbyEventManager | undefined;
let toastCounter = 0;

const otherUsers = computed(() => users.value.filter((u) => u.id !== props.userId));

const pushToast = (message: string) => {
  const id = ++toastCounter;
  toasts.value = [...toasts.value, { id, message }];
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, TOAST_DURATION_MS);
};

const handleVote = async (targetId: string) => {
  if (voteInFlight.value.has(targetId)) return;
  voteInFlight.value.add(targetId);
  try {
    const result = await JitchatAPIService.voteInLobby(props.userId, targetId);
    const next = new Set(myVotes.value);
    if (result.voted) next.add(targetId);
    else next.delete(targetId);
    myVotes.value = next;
  } catch {
    // server error is reflected via SSE; keep UI resilient
  } finally {
    voteInFlight.value.delete(targetId);
  }
};

onMounted(() => {
  eventManager = new LobbyEventManager(props.userId);
  eventManager.setHandlers({
    onRoom: (name) => {
      roomName.value = name;
    },
    onUsers: (list) => {
      users.value = list.filter((u): u is LobbyParticipant => !!u.id);
    },
    onUserJoined: (user) => {
      if (!user.id) return;
      const participant: LobbyParticipant = { id: user.id, username: user.username, intro: user.intro };
      if (!users.value.find((u) => u.id === participant.id)) {
        users.value = [...users.value, participant];
      }
      if (participant.id !== props.userId) {
        pushToast(t('lobbyToastUserJoined', { name: participant.username }));
      }
    },
    onUserLeft: ({ id }) => {
      const leaving = users.value.find((u) => u.id === id);
      users.value = users.value.filter((u) => u.id !== id);
      const nextVotes = new Set(myVotes.value);
      nextVotes.delete(id);
      myVotes.value = nextVotes;
      if (leaving && leaving.id !== props.userId) {
        pushToast(t('lobbyToastUserLeft', { name: leaving.username }));
      }
    },
    onUserKicked: (payload: KickEventPayload) => {
      users.value = users.value.filter((u) => u.id !== payload.id);
      const nextVotes = new Set(myVotes.value);
      nextVotes.delete(payload.id);
      myVotes.value = nextVotes;
      pushToast(t('lobbyToastUserKicked', { name: payload.username }));
    },
    onUserVoted: (payload: VoteEventPayload) => {
      pushToast(
        t('lobbyToastUserVoted', {
          voter: payload.voterName,
          target: payload.targetName,
        }),
      );
    },
    onUserUnvoted: (payload: VoteEventPayload) => {
      pushToast(
        t('lobbyToastUserUnvoted', {
          voter: payload.voterName,
          target: payload.targetName,
        }),
      );
    },
    onMyVotes: (targetIds: string[]) => {
      myVotes.value = new Set(targetIds);
    },
    onBanned: ({ expiry }) => {
      bannedExpiry.value = expiry;
    },
    onError: () => {
      pushToast(t('lobbyConnectionError'));
    },
  });
  eventManager.open();
});

onBeforeUnmount(() => {
  eventManager?.close();
  if (!bannedExpiry.value) {
    JitchatAPIService.leaveLobby(props.userId).catch(() => undefined);
  }
});

const handleLeave = () => emits('leave');
</script>

<template>
  <LobbyBannedScreen
    v-if="bannedExpiry"
    :expiry="bannedExpiry"
    @back="handleLeave"
  />
  <section v-else class="flex flex-col gap-4" aria-labelledby="lobby-heading">
    <div class="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
      <h2 id="lobby-heading" class="text-2xl font-bold sm:text-3xl">
        {{ t('lobbyHeading') }}
      </h2>
      <button
        type="button"
        class="rounded-md bg-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:bg-slate-700 dark:hover:bg-slate-600"
        @click="handleLeave"
      >
        {{ t('lobbyLeaveButton') }}
      </button>
    </div>

    <LobbyJitsiEmbed v-if="roomName" :room="roomName" :display-name="username" />

    <section aria-labelledby="lobby-participants-heading">
      <h2 id="lobby-participants-heading" class="mb-3 text-xl font-semibold sm:text-2xl">
        {{ t('lobbyParticipantsHeading') }}
      </h2>
      <p
        v-if="otherUsers.length === 0"
        class="rounded-md bg-slate-100 p-4 text-sm text-slate-700 sm:text-base dark:bg-slate-800 dark:text-slate-200"
      >
        {{ t('lobbyEmptyMessage') }}
      </p>
      <ul v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="user in otherUsers" :key="user.id" class="h-full">
          <LobbyUserCard
            :id="user.id"
            :username="user.username"
            :intro="user.intro"
            :voted="myVotes.has(user.id)"
            :disabled="voteInFlight.has(user.id)"
            @vote="handleVote"
          />
        </li>
      </ul>
    </section>
  </section>

  <LobbyToasts :toasts="toasts" />
</template>
