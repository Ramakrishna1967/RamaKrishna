<script setup lang="ts">
const props = withDefaults(defineProps<{ text?: string }>(), { text: 'RAMA KRISHNA' })
</script>

<template>
  <div class="particle-title" aria-hidden="true">
    <ParticleWordmark
      :text="props.text"
      mode="hero"
      :max-width-factor="0.94"
      :mobile-max-width-factor="0.92"
    />
  </div>
</template>
