<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 44 })
</script>

<template>
  <svg
    class="brand-mark"
    :width="size * (100 / 68)"
    :height="size"
    viewBox="0 0 100 68"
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
    <circle cx="66" cy="57.5" r="3.2" fill="currentColor" stroke="none" />
    <path d="M76 9 V60" />
    <path d="M76 34.5 L93 9" />
    <path d="M76 34.5 L93 60" />
  </svg>
</template>
