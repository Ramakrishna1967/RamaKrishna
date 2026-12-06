<script setup lang="ts">
const props = withDefaults(defineProps<{ text?: string }>(), { text: 'RAMA KRISHNA' })

const holder = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const failed = ref(false)
const loaded = useState('loaded', () => false)

interface Particle {
  hx: number
  hy: number
  dx: number
  dy: number
  seed: number
  speed: number
  amp: number
  delay: number
  size: number
  tone: number
}

interface TrailPoint {
  x: number
  y: number
  life: number
}

const TRAIL = 8
const CAP_DESKTOP = 9000
const CAP_MOBILE = 5600

let ctx: CanvasRenderingContext2D | null = null
let particles: Particle[] = []
let drawX = new Float32Array(0)
let drawY = new Float32Array(0)
let drawA = new Float32Array(0)
let drawS = new Float32Array(0)
let W = 1
let H = 1
let dpr = 1
let count = 0

let start = 0
let reveal = 0
let dissolve = 0
let scrollY = 0
let viewportH = 1
let scrollBoost = 0
let lastScroll = 0

let visible = true
let reduced = false
let observer: IntersectionObserver | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null

const trail: TrailPoint[] = Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, life: 0 }))
let trailHead = 0
let lastTrailAt = 0

function fitText(context: CanvasRenderingContext2D, lines: string[], maxWidth: number, maxSize: number) {
  const probe = 100
  const font = (size: number) => `600 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`
  context.font = font(probe)
  let widest = 1
  for (const line of lines) widest = Math.max(widest, context.measureText(line).width)
  return Math.min((maxWidth / widest) * probe, maxSize)
}

function buildParticles() {
  const el = holder.value
  const canvas = canvasEl.value
  if (!el || !canvas) return

  W = Math.max(1, el.clientWidth)
  H = Math.max(1, el.clientHeight)
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)

  canvas.width = Math.floor(W * dpr)
  canvas.height = Math.floor(H * dpr)
  ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) {
    failed.value = true
    return
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const off = document.createElement('canvas')
  off.width = Math.round(W)
  off.height = Math.round(H)
  const offCtx = off.getContext('2d', { willReadFrequently: true })
  if (!offCtx) {
    failed.value = true
    return
  }

  const mobile = W < 760
  const lines = mobile ? ['RAMA', 'KRISHNA'] : ['RAMA KRISHNA']
  const maxWidth = W * (mobile ? 0.86 : 0.9)
  const maxSize = H * (mobile ? 0.46 : 0.52)
  const size = Math.floor(fitText(offCtx, lines, maxWidth, maxSize))
  const font = `600 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`

  offCtx.clearRect(0, 0, W, H)
  offCtx.fillStyle = '#ffffff'
  offCtx.textAlign = 'center'
  offCtx.textBaseline = 'middle'
  offCtx.font = font
  if ('letterSpacing' in offCtx) (offCtx as any).letterSpacing = `${Math.round(-size * 0.035)}px`

  const lineHeight = size * 0.84
  const total = (lines.length - 1) * lineHeight
  lines.forEach((line, i) => {
    const y = H / 2 - total / 2 + i * lineHeight
    offCtx.fillText(line, W / 2, y)
  })

  const data = offCtx.getImageData(0, 0, off.width, off.height).data
  const step = mobile ? 3 : 2
  const coords: number[] = []

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const a = data[(y * off.width + x) * 4 + 3]
      if (a > 110) coords.push(x, y)
    }
  }

  const rawCount = Math.floor(coords.length / 2)
  if (!rawCount) {
    failed.value = true
    return
  }

  const cap = mobile ? CAP_MOBILE : CAP_DESKTOP
  const keep = Math.max(1, Math.ceil(rawCount / cap))
  const next: Particle[] = []

  for (let i = 0; i < rawCount; i += keep) {
    const x = coords[i * 2]!
    const y = coords[i * 2 + 1]!
    const ang = Math.random() * Math.PI * 2
    const up = Math.random() * 0.6 + 0.2
    next.push({
      hx: x - W / 2 + (Math.random() - 0.5) * 2,
      hy: H / 2 - y + (Math.random() - 0.5) * 2,
      dx: Math.cos(ang) * up,
      dy: Math.sin(ang) * up + (Math.random() - 0.5) * 0.6,
      seed: Math.random(),
      speed: 0.4 + Math.random() * 0.7,
      amp: 0.5 + Math.random() * 2.4,
      delay: Math.random() * 0.42,
      size: 0.6 + Math.random() * 0.9,
      tone: Math.random()
    })
  }

  particles = next
  count = next.length
  drawX = new Float32Array(count)
  drawY = new Float32Array(count)
  drawA = new Float32Array(count)
  drawS = new Float32Array(count)

  if (reduced) {
    reveal = 1
    draw(performance.now(), 16)
  }
}

function pushTrail(clientX: number, clientY: number) {
  const el = holder.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const lx = clientX - rect.left
  const ly = clientY - rect.top
  if (lx < -60 || ly < -60 || lx > rect.width + 60 || ly > rect.height + 60) return

  const now = performance.now()
  if (now - lastTrailAt < 13) return
  lastTrailAt = now

  const wx = lx - rect.width / 2
  const wy = rect.height / 2 - ly
  trailHead = (trailHead + 1) % TRAIL
  const point = trail[trailHead]!
  point.x = wx
  point.y = wy
  point.life = 1
}

function onPointerMove(e: PointerEvent) {
  if (!visible) return
  pushTrail(e.clientX, e.clientY)
}

function onScroll() {
  scrollY = window.scrollY || 0
  const delta = Math.abs(scrollY - lastScroll)
  lastScroll = scrollY
  if (delta < 40) scrollBoost = Math.max(scrollBoost, Math.min(delta / 90, 1))
}

function draw(now: number, dt: number) {
  if (!ctx) return

  const t = (now - start) / 1000
  const step = dt / 16.7

  if (loaded.value && !reduced) reveal = Math.min(1, reveal + dt / 900)

  const target = reduced ? 0 : Math.min(1, scrollY / Math.max(1, viewportH * 0.92))
  dissolve += (target - dissolve) * Math.min(1, dt / 120)
  scrollBoost *= Math.pow(0.86, step)
  if (scrollBoost < 0.001) scrollBoost = 0

  for (const p of trail) p.life *= Math.pow(0.9, step)

  ctx.clearRect(0, 0, W, H)
  if (!count) return

  const activeTrails: TrailPoint[] = []
  for (const p of trail) if (p.life > 0.01) activeTrails.push(p)

  const scrollFade = 1 - dissolve * 0.82

  for (let i = 0; i < count; i++) {
    const p = particles[i]!
    const progRaw = Math.max(0, Math.min(1, (reveal - p.delay) / 0.58))
    const prog = 1 - Math.pow(1 - progRaw, 3)
    if (prog <= 0) {
      drawA[i] = 0
      continue
    }

    const scatter = 26 + p.tone * 300
    let x = p.hx + p.dx * scatter * (1 - prog)
    let y = p.hy + p.dy * scatter * (1 - prog)

    const drift = t * p.speed
    x += Math.sin(drift + p.seed * 6.2831) * p.amp * (0.35 + prog * 0.65)
    y += Math.cos(drift * 1.17 + p.seed * 8) * p.amp * 0.8 * (0.35 + prog * 0.65)

    for (const point of activeTrails) {
      const ddx = x - point.x
      const ddy = y - point.y
      const d2 = ddx * ddx + ddy * ddy
      if (d2 < 8100 && d2 > 0.0001) {
        const d = Math.sqrt(d2)
        const force = (1 - d / 90) * point.life
        const push = (force * 38) / d
        x += ddx * push
        y += ddy * push
      }
    }

    const burst = dissolve + scrollBoost * 0.55
    x += p.dx * burst * (70 + p.tone * 240)
    y += p.dy * burst * (70 + p.tone * 240)

    drawX[i] = x
    drawY[i] = y
    drawA[i] = (0.52 + p.tone * 0.48) * prog * scrollFade
    drawS[i] = p.size * (0.35 + prog * 0.65) * 2.1
  }

  const alphas = [0.28, 0.58, 0.92]
  ctx.fillStyle = 'rgb(241, 248, 244)'

  for (let bucket = 0; bucket < 3; bucket++) {
    ctx.globalAlpha = alphas[bucket]!
    for (let i = 0; i < count; i++) {
      const a = drawA[i]!
      const b = a < 0.3 ? 0 : a < 0.62 ? 1 : 2
      if (b !== bucket || a <= 0.02) continue
      const s = drawS[i]!
      ctx.fillRect(drawX[i]! - s / 2, drawY[i]! - s / 2, s, s)
    }
  }

  ctx.globalAlpha = 1
}

function scheduleRebuild() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    buildParticles()
  }, 220)
}

function onResize() {
  viewportH = window.innerHeight || 1
  scheduleRebuild()
}

useFrameLoop(
  (now, dt) => draw(now, dt),
  () => !reduced && visible && loaded.value
)

onMounted(async () => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  viewportH = window.innerHeight || 1
  scrollY = window.scrollY || 0
  lastScroll = scrollY
  const el = canvasEl.value
  if (!el) {
    failed.value = true
    return
  }

  try {
    await Promise.race([
      document.fonts?.load('600 120px "General Sans"'),
      new Promise((resolve) => setTimeout(resolve, 1500))
    ])
  } catch {
    /* the fallback face is fine */
  }

  buildParticles()
  start = performance.now()
  if (reduced) {
    reveal = 1
    draw(start, 16)
  }

  const holderEl = holder.value
  if (holderEl && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        visible = !!entries[0]?.isIntersecting
      },
      { threshold: 0.01 }
    )
    observer.observe(holderEl)
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  document.fonts?.ready.then(() => scheduleRebuild())
})

onBeforeUnmount(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  observer?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  particles = []
  count = 0
  ctx = null
})
</script>

<template>
  <div ref="holder" class="particle-title" aria-hidden="true">
    <canvas ref="canvasEl" class="particle-title__canvas" />
    <span class="particle-title__fallback" :class="{ 'is-visible': failed }">{{ props.text }}</span>
  </div>
</template>
