<script setup lang="ts">
import JitchatLogo from '@src/assets/logo.png';
</script>

<template>
  <header class="mb-6 flex items-center justify-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
    <img :src="JitchatLogo" alt="JitChat Logo" class="h-10 w-10 sm:h-12 sm:w-12" />
    <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">JitChat</h1>
  </header>
</template>
