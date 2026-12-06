<script setup lang="ts">
const el = ref<HTMLDivElement | null>(null)

function makeTile(size: number, seed: number) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(size, size)
  const d = img.data
  let s = seed
  for (let i = 0; i < d.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0
    const v = (s >>> 24) & 255
    d[i] = v
    d[i + 1] = v
    d[i + 2] = v
    d[i + 3] = 44
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}

onMounted(() => {
  const node = el.value
  if (!node) return
  const tile = makeTile(220, 137)
  node.style.backgroundImage = `url(${tile})`
  node.style.backgroundSize = '220px 220px'
})
</script>

<template>
  <div ref="el" class="grain" aria-hidden="true" />
</template>
