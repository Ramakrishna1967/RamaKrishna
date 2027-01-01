<script setup lang="ts">
const SECTIONS = [
  { id: 'hero', label: 'Intro', index: '01' },
  { id: 'about', label: 'About', index: '02' },
  { id: 'shadow', label: 'SHADOW', index: '03' },
  { id: 'cases', label: 'Projects', index: '04' },
  { id: 'github', label: 'GitHub', index: '05' },
  { id: 'services', label: 'Services', index: '06' },
  { id: 'team', label: 'Team', index: '07' },
  { id: 'contact', label: 'Contact', index: '08' }
]

const active = ref(SECTIONS[0]!)
const progress = ref(0)
const sectionProgress = ref(0)
const percent = ref(0)
const visible = ref(false)
const ticks = ref<number[]>(SECTIONS.map(() => 0))

let ticking = false

function measure() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  ticks.value = SECTIONS.map((section) => {
    const el = document.getElementById(section.id)
    if (!el) return 0
    const top = el.getBoundingClientRect().top + window.scrollY
    return max > 0 ? Math.min(1, Math.max(0, top / max)) : 0
  })
}

function update() {
  const midpoint = window.innerHeight * 0.5
  let current = SECTIONS[0]!

  for (const section of SECTIONS) {
    const el = document.getElementById(section.id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= midpoint) current = section
  }

  active.value = current

  const max = document.documentElement.scrollHeight - window.innerHeight
  const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
  progress.value = value
  percent.value = Math.round(value * 100)

  const el = document.getElementById(current.id)
  if (el) {
    const rect = el.getBoundingClientRect()
    const top = rect.top + window.scrollY
    const span = Math.max(1, rect.height - window.innerHeight, rect.height * 0.5)
    sectionProgress.value = Math.min(1, Math.max(0, (window.scrollY - top) / span))
  } else {
    sectionProgress.value = 0
  }

  visible.value = window.scrollY > window.innerHeight * 0.55 && current.id !== 'contact'
}

function onScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    ticking = false
    update()
  })
}

function onResize() {
  measure()
  update()
}

onMounted(() => {
  measure()
  update()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  window.addEventListener('load', onResize, { once: true })
  window.setTimeout(onResize, 1400)
  window.setTimeout(onResize, 3000)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <div class="hud" :class="{ 'is-visible': visible }" aria-hidden="true">
    <span class="hud__index">{{ active.index }}</span>
    <span class="hud__label">{{ active.label }}</span>
    <span class="hud__rail">
      <i class="hud__fill" :style="{ transform: `scaleX(${progress})` }" />
      <b
        v-for="(tick, i) in ticks"
        :key="SECTIONS[i]!.id"
        class="hud__tick"
        :class="{ 'is-active': active.id === SECTIONS[i]!.id, 'is-past': progress >= tick }"
        :style="{ left: `${tick * 100}%` }"
      >
        <i
          v-if="active.id === SECTIONS[i]!.id"
          class="hud__tick-fill"
          :style="{ transform: `scaleY(${sectionProgress})` }"
        />
      </b>
    </span>
    <span class="hud__pct">{{ String(percent).padStart(2, '0') }}%</span>
  </div>
</template>
