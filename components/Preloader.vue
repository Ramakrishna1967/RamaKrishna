<script setup lang="ts">
const loaded = useState('loaded', () => false)
const done = ref(false)
const leaving = ref(false)
const progress = ref(0)

let interval: ReturnType<typeof setInterval> | null = null
let safety: ReturnType<typeof setTimeout> | null = null

const display = computed(() => String(progress.value).padStart(3, '0'))

function markReady() {
  document.documentElement.classList.add('site-ready')
  document.documentElement.classList.remove('js-fallback')
}

onMounted(() => {
  const nuxtApp = useNuxtApp() as any
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reduce) {
    markReady()
    progress.value = 100
    loaded.value = true
    done.value = true
    return
  }

  if (loaded.value) {
    markReady()
    done.value = true
    return
  }

  document.body.classList.add('is-locked')
  nuxtApp.$lenis?.stop()

  const duration = 1400
  const start = performance.now()
  let finished = false

  const finish = () => {
    if (finished) return
    finished = true
    markReady()
    progress.value = 100
    loaded.value = true
    leaving.value = true
    window.setTimeout(() => {
      done.value = true
      document.body.classList.remove('is-locked')
      nuxtApp.$lenis?.start()
    }, 1050)
  }

  // Timer-driven so a throttled tab can never freeze the loader.
  interval = window.setInterval(() => {
    const p = Math.min(1, (performance.now() - start) / duration)
    const eased = 1 - Math.pow(1 - p, 4)
    progress.value = Math.min(99, Math.round(eased * 100))
    if (p >= 1) {
      if (interval) window.clearInterval(interval)
      finish()
    }
  }, 50)

  safety = window.setTimeout(() => {
    if (interval) window.clearInterval(interval)
    finish()
  }, duration + 900)
})

onBeforeUnmount(() => {
  if (interval) window.clearInterval(interval)
  if (safety) window.clearTimeout(safety)
})
</script>

<template>
  <div v-if="!done" class="preloader" :class="{ 'is-leaving': leaving }" aria-hidden="true">
    <div class="preloader__panel preloader__panel--a" />
    <div class="preloader__panel preloader__panel--b" />
    <div class="preloader__panel preloader__panel--c" />

    <div class="preloader__count">{{ display }}</div>

    <div class="preloader__track">
      <span class="preloader__fill" :style="{ transform: `scaleX(${progress / 100})` }" />
    </div>
  </div>
</template>
