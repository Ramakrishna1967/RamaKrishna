<script setup lang="ts">
const props = withDefaults(defineProps<{ value: number; duration?: number }>(), { duration: 1500 })

const el = ref<HTMLElement | null>(null)
const shown = ref(props.value)

let raf = 0
let inView = false
let observer: IntersectionObserver | null = null

function format(value: number) {
  return Math.round(value).toLocaleString('en-US')
}

function animate() {
  cancelAnimationFrame(raf)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const to = props.value

  if (reduce || to === 0) {
    shown.value = to
    return
  }

  const from = 0
  const start = performance.now()
  const duration = props.duration
  shown.value = from

  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - t, 4)
    shown.value = Math.round(from + (to - from) * eased)
    if (t < 1) raf = requestAnimationFrame(tick)
    else shown.value = to
  }

  raf = requestAnimationFrame(tick)
}

onMounted(() => {
  if (!('IntersectionObserver' in window) || !el.value) {
    inView = true
    animate()
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0]?.isIntersecting) return
      inView = true
      observer?.disconnect()
      observer = null
      animate()
    },
    { threshold: 0.35 }
  )
  observer.observe(el.value)
})

watch(
  () => props.value,
  () => {
    if (inView) animate()
  }
)

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
})
</script>

<template>
  <span ref="el" class="countup">{{ format(shown) }}</span>
</template>
