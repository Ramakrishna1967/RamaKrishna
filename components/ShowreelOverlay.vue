<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    open: boolean
    duration?: number
    chapters?: { at: number; label: string; meta: string }[]
  }>(),
  {
    duration: 24,
    chapters: () => []
  }
)

const emit = defineEmits<{ (e: 'close'): void }>()

const reelRef = ref<{ seek: (t: number) => void } | null>(null)
const frameRef = ref<HTMLDivElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
const playing = ref(true)
const time = ref(0)
const session = ref(0)
const chromeVisible = ref(true)
const scrubbing = ref(false)

let idleTimer: ReturnType<typeof setTimeout> | null = null
let lastFocused: HTMLElement | null = null

const { soundOn, toggle: toggleSound } = useAudio()

const progress = computed(() => (props.duration ? Math.min(1, time.value / props.duration) : 0))

const chapterIndex = computed(() => {
  let idx = 0
  props.chapters.forEach((c, i) => {
    if (time.value >= c.at) idx = i
  })
  return idx
})

const chapter = computed(() => props.chapters[chapterIndex.value] || { label: 'Showreel', meta: '' })

function fmt(value: number) {
  const total = Math.max(0, Math.floor(value))
  const m = String(Math.floor(total / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}

function showChrome() {
  chromeVisible.value = true
  if (idleTimer) clearTimeout(idleTimer)
  if (playing.value) {
    idleTimer = setTimeout(() => {
      chromeVisible.value = false
    }, 2600)
  }
}

function togglePlay() {
  playing.value = !playing.value
  showChrome()
}

function onTime(value: number) {
  time.value = value
}

function seekTo(value: number) {
  const t = Math.max(0, Math.min(props.duration, value))
  reelRef.value?.seek(t)
  time.value = t
}

function onTrackPointer(e: PointerEvent) {
  const track = e.currentTarget as HTMLElement
  const rect = track.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  seekTo(ratio * props.duration)
  scrubbing.value = true
  track.setPointerCapture?.(e.pointerId)
}

function onTrackMove(e: PointerEvent) {
  if (!scrubbing.value) return
  const track = e.currentTarget as HTMLElement
  const rect = track.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  seekTo(ratio * props.duration)
}

function onTrackUp() {
  scrubbing.value = false
}

function onMute() {
  toggleSound()
}

function focusables() {
  const root = frameRef.value
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
  ).filter((el) => !el.hasAttribute('disabled') && el.tabIndex !== -1 && el.getClientRects().length > 0)
}

async function onFullscreen() {
  if (!frameRef.value) return
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await frameRef.value.requestFullscreen()
  } catch {
    /* ignore */
  }
}

function close() {
  emit('close')
}

function onKey(e: KeyboardEvent) {
  if (!props.open) return
  if (e.key === 'Tab') {
    const list = focusables()
    if (!list.length) return
    const first = list[0]!
    const last = list[list.length - 1]!
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  } else if (e.key === 'Escape') {
    e.preventDefault()
    close()
  } else if (e.key === ' ' || e.code === 'Space') {
    e.preventDefault()
    togglePlay()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    seekTo(time.value + 2)
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    seekTo(time.value - 2)
  } else if (e.key.toLowerCase() === 'm') {
    onMute()
  }
}

watch(
  () => props.open,
  async (open) => {
    const nuxtApp = useNuxtApp() as any
    if (open) {
      lastFocused = document.activeElement as HTMLElement | null
      session.value += 1
      time.value = 0
      playing.value = true
      chromeVisible.value = true
      document.body.classList.add('is-locked')
      nuxtApp.$lenis?.stop()
      await nextTick()
      closeRef.value?.focus()
      showChrome()
    } else {
      playing.value = false
      if (idleTimer) clearTimeout(idleTimer)
      if (soundOn.value) toggleSound()
      document.body.classList.remove('is-locked')
      nuxtApp.$lenis?.start()
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      lastFocused?.focus({ preventScroll: true })
      lastFocused = null
    }
  }
)

onMounted(() => {
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (idleTimer) clearTimeout(idleTimer)
  if (props.open) document.body.classList.remove('is-locked')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="player">
      <div
        v-if="open"
        class="player"
        :class="{ 'is-idle': !chromeVisible }"
        role="dialog"
        aria-modal="true"
        aria-label="Showreel"
        @mousemove="showChrome"
        @touchstart.passive="showChrome"
      >
        <div ref="frameRef" class="player-frame">
          <ReelCanvas
            :key="session"
            ref="reelRef"
            :playing="playing"
            :duration="duration"
            quality="full"
            @time="onTime"
          />

          <div class="player-grain" aria-hidden="true" />

          <div class="player-top">
            <p>RAMA KRISHNA — SHOWREEL 2026</p>
            <button ref="closeRef" type="button" class="player-close" aria-label="Close showreel" @click="close">
              <span>BACK TO SITE</span>
              <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
                <path d="M2 2l10 10M12 2 2 12" />
              </svg>
            </button>
          </div>

          <div class="player-chapter" aria-live="polite">
            <span class="player-chapter__index">0{{ chapterIndex + 1 }} / 0{{ chapters.length || 6 }}</span>
            <h2>{{ chapter.label }}</h2>
            <p>{{ chapter.meta }}</p>
          </div>

          <div class="player-controls" :class="{ 'is-visible': chromeVisible }">
            <div class="player-bar">
              <button type="button" class="player-icon" :aria-label="playing ? 'Pause' : 'Play'" @click="togglePlay">
                <svg v-if="playing" viewBox="0 0 14 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
                  <path d="M4.5 2v12M9.5 2v12" />
                </svg>
                <svg v-else viewBox="0 0 14 16" fill="currentColor" aria-hidden="true">
                  <path d="M2 1.5v13L12.5 8z" />
                </svg>
              </button>

              <span class="player-time">{{ fmt(time) }}</span>

              <div
                class="player-track"
                role="slider"
                tabindex="0"
                aria-label="Seek"
                aria-valuemin="0"
                :aria-valuemax="Math.round(duration)"
                :aria-valuenow="Math.round(time)"
                @pointerdown="onTrackPointer"
                @pointermove="onTrackMove"
                @pointerup="onTrackUp"
                @pointercancel="onTrackUp"
                @keydown.left.prevent="seekTo(time - 2)"
                @keydown.right.prevent="seekTo(time + 2)"
              >
                <span class="player-track__line">
                  <span class="player-track__fill" :style="{ transform: `scaleX(${progress})` }" />
                </span>
              </div>

              <span class="player-time player-time--total">{{ fmt(duration) }}</span>

              <button type="button" class="player-icon player-sound" :aria-label="soundOn ? 'Mute' : 'Unmute'" @click="onMute">
                <svg viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true">
                  <path d="M1 5h2.6L7 1.6v10.8L3.6 9H1z" />
                  <path v-if="soundOn" d="M9.6 4.4a3.4 3.4 0 010 5.2M11.6 2.6a6 6 0 010 8.8" />
                  <path v-else d="M9.8 5l4 4M13.8 5l-4 4" />
                </svg>
                <span>{{ soundOn ? 'MUTE' : 'UNMUTE' }}</span>
              </button>

              <button type="button" class="player-icon" aria-label="Fullscreen" @click="onFullscreen">
                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
                  <path d="M5 2H2v3M9 2h3v3M5 12H2V9M9 12h3V9" />
                </svg>
              </button>
            </div>
          </div>

          <div class="player-recdot" aria-hidden="true"><i /> REC</div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
