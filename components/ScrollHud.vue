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
const percent = ref(0)
const visible = ref(false)

let ticking = false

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

onMounted(() => {
  update()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', update)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', update)
})
</script>

<template>
  <div class="hud" :class="{ 'is-visible': visible }" aria-hidden="true">
    <span class="hud__index">{{ active.index }}</span>
    <span class="hud__label">{{ active.label }}</span>
    <span class="hud__rail"><i :style="{ transform: `scaleX(${progress})` }" /></span>
    <span class="hud__pct">{{ String(percent).padStart(2, '0') }}%</span>
  </div>
</template>
