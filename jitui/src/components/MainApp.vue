<script setup lang="ts">
import { computed, ref } from 'vue';
import JitChatHeader from '@src/components/JitChatHeader.vue';
import UserEntryForm from '@src/components/UserEntryForm.vue';
import User from '@src/interfaces/user';
import WaitingRoom from '@src/components/WaitingRoom.vue';
import MeetingPoint from './MeetingPoint.vue';
import LobbyView from '@src/components/LobbyView.vue';

type View = 'entry' | 'waiting' | 'lobby' | 'meeting';

const wantsLobbyOnEntry = ref(
  typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('lobby'),
);

const currentView = ref<View>('entry');
const currentUser = ref<User | null>(null);
const roomID = ref<string | null>(null);

const handleUserSet = (addedUser: User) => {
  if (!addedUser.id) {
    console.error('The added user which was returned from server after submit did not have an ID!');
    return;
  }
  currentUser.value = addedUser;
  if (wantsLobbyOnEntry.value) {
    wantsLobbyOnEntry.value = false;
    currentView.value = 'lobby';
  } else {
    currentView.value = 'waiting';
  }
};

const connectToRoom = (room: string) => {
  roomID.value = room;
  currentView.value = 'meeting';
};

const joinLobby = () => {
  currentView.value = 'lobby';
};

const leaveLobby = () => {
  currentView.value = 'waiting';
};

const userId = computed(() => currentUser.value?.id ?? '');
const userName = computed(() => currentUser.value?.username ?? '');
</script>

<template>
  <JitChatHeader v-if="currentView !== 'meeting'" />
  <UserEntryForm v-if="currentView === 'entry'" @user-set-success="handleUserSet" />
  <WaitingRoom
    v-else-if="currentView === 'waiting'"
    :user-id="userId"
    @talk="connectToRoom"
    @join-lobby="joinLobby"
  />
  <LobbyView
    v-else-if="currentView === 'lobby'"
    :user-id="userId"
    :username="userName"
    @leave="leaveLobby"
  />
  <MeetingPoint v-else-if="currentView === 'meeting' && roomID" :room="roomID" />
</template>
