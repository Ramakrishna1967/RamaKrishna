<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

useHead({
  title: 'Page not found — Rama Krishna',
  meta: [{ name: 'robots', content: 'noindex' }]
})

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="error-page">
    <header class="error-top">
      <BrandMark :size="42" />
      <p class="meta">{{ props.error.statusCode || 404 }}</p>
    </header>

    <main class="error-main">
      <p class="meta">/ LOST SIGNAL</p>
      <h1>{{ props.error.statusCode === 404 ? 'Page not found.' : 'Something went wrong.' }}</h1>
      <p class="error-copy">
        {{ props.error.statusMessage || 'The page you are looking for does not exist.' }}
      </p>
      <button type="button" @click="goHome">
        <span>Back to home</span>
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
          <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
        </svg>
      </button>
    </main>

    <footer class="error-foot">
      <span>RAMA KRISHNA</span>
      <span>AI ENGINEER</span>
    </footer>
  </div>
</template>

<style scoped>
.error-page {
  display: flex;
  flex-direction: column;
  min-height: 100svh;
  padding: 2rem var(--gutter);
  background: var(--bg);
  color: var(--ink);
}

.error-top,
.error-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.error-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  max-width: 70rem;
  padding: 8rem 0;
}

.error-main h1 {
  margin: 2rem 0 1.6rem;
  font-size: clamp(3.4rem, 8vw, 8.4rem);
  font-weight: 600;
  line-height: 0.92;
  letter-spacing: -0.045em;
}

.error-copy {
  max-width: 42rem;
  margin: 0 0 3.4rem;
  color: var(--muted);
}

.error-main button {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink);
  font-size: var(--fs-meta);
  font-weight: 500;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  cursor: pointer;
}

.error-main button svg {
  width: 1.15rem;
  height: 1.15rem;
  transition: transform 0.4s var(--ease);
}

.error-main button:hover svg {
  transform: translate(0.25rem, -0.25rem);
}

.error-foot {
  color: var(--muted);
  font-size: var(--fs-meta);
  font-weight: 500;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}
</style>
