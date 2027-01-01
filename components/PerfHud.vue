<script setup lang="ts">
const enabled = ref(false)
const fps = ref(0)
const frame = ref(0)

let lastSample = 0

useFrameLoop((now, dt) => {
  if (now - lastSample < 350) return
  lastSample = now
  frame.value = Math.round(dt * 10) / 10
  fps.value = Math.round(1000 / dt)
})

onMounted(() => {
  if (new URLSearchParams(window.location.search).has('perf')) enabled.value = true
})
</script>

<template>
  <div v-if="enabled" class="perf-hud" aria-hidden="true">
    <span>{{ fps }} FPS</span>
    <span>{{ frame }} MS</span>
  </div>
</template>
