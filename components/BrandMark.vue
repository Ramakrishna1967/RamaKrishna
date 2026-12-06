<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 44 })
</script>

<template>
  <svg
    class="brand-mark"
    :width="size * 0.94"
    :height="size"
    viewBox="0 0 64 68"
    fill="none"
    stroke="currentColor"
    stroke-width="4.6"
    stroke-linecap="square"
    aria-hidden="true"
  >
    <path d="M17 9 V60" />
    <path d="M17 11 H33 C44.5 11 50 18.5 50 25 C50 32.5 44 39 33 39 H17" />
    <path d="M33 39 L52.5 60" />
    <circle cx="52.5" cy="10.5" r="4.6" stroke-width="2.6" />
  </svg>
</template>
