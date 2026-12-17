<script setup lang="ts">
import { profile } from '~/data/content'

const loaded = useState('loaded', () => false)
</script>

<template>
  <header class="site-header" :class="{ 'is-ready': loaded }">
    <a class="start-link" :href="`mailto:${profile.email}?subject=Project%20enquiry`" data-cursor="MAIL" data-magnetic>
      <span class="start-link__mask">
        <span class="start-link__text">START A PROJECT</span>
        <span class="start-link__text start-link__text--ghost" aria-hidden="true">START A PROJECT</span>
      </span>
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
        <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
      </svg>
    </a>
  </header>
</template>
