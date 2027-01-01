<script setup lang="ts">
const root = ref<HTMLElement | null>(null)
const active = ref(false)
const hovering = ref(false)
const pressed = ref(false)
const label = ref('')

let raf = 0
let started = false
let x = 0
let y = 0
let targetX = 0
let targetY = 0

function onPointerMove(event: PointerEvent) {
  targetX = event.clientX
  targetY = event.clientY
  if (!active.value) {
    x = targetX
    y = targetY
    active.value = true
  }
}

function onPointerOver(event: PointerEvent) {
  const node = event.target as HTMLElement | null
  const target = node?.closest<HTMLElement>('[data-cursor], a, button')
  if (!target) {
    hovering.value = false
    label.value = ''
    return
  }

  hovering.value = true
  const text = target.dataset.cursor
  label.value = text && text !== 'true' ? text : ''
}

function onPointerLeave() {
  active.value = false
  hovering.value = false
  label.value = ''
}

function onPointerDown() {
  pressed.value = true
}

function onPointerUp() {
  pressed.value = false
}

function render() {
  x += (targetX - x) * 0.2
  y += (targetY - y) * 0.2
  const el = root.value
  if (el) el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
  raf = requestAnimationFrame(render)
}

onMounted(() => {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduce) return

  started = true
  document.documentElement.classList.add('has-cursor')

  x = window.innerWidth / 2
  y = window.innerHeight / 2
  targetX = x
  targetY = y
  raf = requestAnimationFrame(render)

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('pointerover', onPointerOver, { passive: true })
  document.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('blur', onPointerLeave)
})

onBeforeUnmount(() => {
  if (!started) return
  cancelAnimationFrame(raf)
  window.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerover', onPointerOver)
  document.removeEventListener('pointerleave', onPointerLeave)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('blur', onPointerLeave)
  document.documentElement.classList.remove('has-cursor')
})
</script>

<template>
  <div
    ref="root"
    class="cursor"
    :class="{ 'is-active': active, 'is-hover': hovering, 'is-pressed': pressed, 'has-label': label }"
    aria-hidden="true"
  >
    <span class="cursor__ring" />
    <span class="cursor__dot" />
    <span class="cursor__label">{{ label }}</span>
  </div>
</template>
