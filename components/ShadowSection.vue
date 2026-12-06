<script setup lang="ts">
import { profile, shadow } from '~/data/content'

const stage = ref<HTMLDivElement | null>(null)
const sceneEl = ref<HTMLCanvasElement | null>(null)
const active = ref(false)

let ctx: CanvasRenderingContext2D | null = null
let W = 1
let H = 1
let dpr = 1
let start = 0
let visible = true
let reduced = false
let observer: IntersectionObserver | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null

const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

const tools = [
  { label: 'TERMINAL', angle: -0.42, ring: 1.02 },
  { label: 'FILES', angle: 0.82, ring: 0.94 },
  { label: 'BROWSER', angle: 2.02, ring: 1.07 },
  { label: 'CALENDAR', angle: 3.18, ring: 0.96 },
  { label: 'SLIDES', angle: 4.36, ring: 1.03 }
]

const cycle = 13

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  c.beginPath()
  c.moveTo(x + radius, y)
  c.arcTo(x + w, y, x + w, y + h, radius)
  c.arcTo(x + w, y + h, x, y + h, radius)
  c.arcTo(x, y + h, x, y, radius)
  c.arcTo(x, y, x + w, y, radius)
  c.closePath()
}

function nodePositions(t: number, cx: number, cy: number, rx: number, ry: number) {
  return tools.map((tool, i) => {
    const angle = tool.angle + t * (0.105 + i * 0.006)
    return {
      ...tool,
      x: cx + Math.cos(angle) * rx * tool.ring,
      y: cy + Math.sin(angle) * ry * tool.ring,
      depth: 0.5 + 0.5 * Math.sin(angle)
    }
  })
}

function drawCore(t: number, cx: number, cy: number, scale: number, mobile: boolean) {
  if (!ctx) return
  const r = scale * (mobile ? 0.043 : 0.036)
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.5)

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 4.4)
  glow.addColorStop(0, 'rgba(216, 255, 247, 0.46)')
  glow.addColorStop(0.24, 'rgba(159, 230, 217, 0.16)')
  glow.addColorStop(1, 'rgba(159, 230, 217, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(cx, cy, r * 4.4, 0, Math.PI * 2)
  ctx.fill()

  for (let i = 0; i < 3; i++) {
    const rr = r * (1.75 + i * 0.72) + Math.sin(t * 1.2 + i * 1.4) * 3
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.22 - i * 0.055})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(cx, cy, rr, 0, Math.PI * 2)
    ctx.stroke()
  }

  for (let i = 0; i < 3; i++) {
    const a = t * (0.42 + i * 0.16) + i * 2.1
    ctx.strokeStyle = `rgba(216, 255, 247, ${0.34 - i * 0.07})`
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(cx, cy, r * (1.28 + i * 0.26), a, a + 0.72)
    ctx.stroke()
  }

  const core = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.24, 0, cx, cy, r * (1.05 + pulse * 0.08))
  core.addColorStop(0, 'rgba(255, 255, 255, 0.98)')
  core.addColorStop(0.5, 'rgba(216, 255, 247, 0.9)')
  core.addColorStop(1, 'rgba(159, 230, 217, 0.16)')
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(cx, cy, r * (1.02 + pulse * 0.08), 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawLinks(t: number, cx: number, cy: number, rx: number, ry: number) {
  if (!ctx) return
  const nodes = nodePositions(t, cx, cy, rx, ry)

  for (const node of nodes) {
    const dx = node.x - cx
    const dy = node.y - cy
    const len = Math.hypot(dx, dy) || 1
    const px = -dy / len
    const py = dx / len
    const curve = 16 + node.depth * 14
    const mx = (cx + node.x) / 2 + px * curve
    const my = (cy + node.y) / 2 + py * curve

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.quadraticCurveTo(mx, my, node.x, node.y)
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.06 + node.depth * 0.1})`
    ctx.lineWidth = 1
    ctx.setLineDash([3, 9])
    ctx.lineDashOffset = -t * (16 + node.depth * 22)
    ctx.stroke()
    ctx.setLineDash([])

    const u = (t * 0.16 + node.angle * 0.24) % 1
    const qx = (1 - u) * (1 - u) * cx + 2 * (1 - u) * u * mx + u * u * node.x
    const qy = (1 - u) * (1 - u) * cy + 2 * (1 - u) * u * my + u * u * node.y
    ctx.fillStyle = `rgba(216, 255, 247, ${0.16 + node.depth * 0.34})`
    ctx.beginPath()
    ctx.arc(qx, qy, 1.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawNodes(t: number, cx: number, cy: number, rx: number, ry: number) {
  if (!ctx) return
  const nodes = nodePositions(t, cx, cy, rx, ry)
  const nw = Math.max(74, Math.min(116, W * 0.076))
  const nh = nw * 0.34
  const labelSize = Math.max(9, nw * 0.085)

  for (const node of nodes) {
    const alpha = 0.42 + node.depth * 0.5
    ctx.save()
    ctx.translate(node.x, node.y)

    roundRect(ctx, -nw / 2, -nh / 2, nw, nh, 7)
    ctx.fillStyle = `rgba(4, 16, 17, ${0.58 + node.depth * 0.24})`
    ctx.fill()
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.12 + node.depth * 0.22})`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = `rgba(159, 230, 217, ${0.34 + node.depth * 0.46})`
    ctx.beginPath()
    ctx.arc(-nw / 2 + 12, 0, 2.1, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = `rgba(238, 243, 239, ${alpha})`
    ctx.font = `500 ${labelSize}px "General Sans", Arial, sans-serif`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(node.label, -nw / 2 + 21, 0.5)

    ctx.restore()
  }
}

function terminalRect() {
  const w = Math.min(W * 0.31, 460)
  const h = Math.min(H * 0.29, 280)
  return { x: W * 0.94 - w, y: H * 0.88 - h, w, h }
}

function drawTerminal(t: number, rect: { x: number; y: number; w: number; h: number }) {
  if (!ctx) return
  const { x, y, w, h } = rect
  const local = t % cycle

  ctx.save()
  roundRect(ctx, x - 1, y - 1, w + 2, h + 2, 11)
  ctx.fillStyle = 'rgba(159, 230, 217, 0.035)'
  ctx.fill()
  ctx.restore()

  roundRect(ctx, x, y, w, h, 10)
  ctx.fillStyle = 'rgba(3, 12, 13, 0.8)'
  ctx.fill()

  roundRect(ctx, x, y, w, h, 10)
  ctx.strokeStyle = 'rgba(238, 243, 239, 0.13)'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.save()
  roundRect(ctx, x, y, w, 34, 10)
  ctx.clip()
  ctx.fillStyle = 'rgba(238, 243, 239, 0.045)'
  ctx.fillRect(x, y, w, 34)
  ctx.restore()

  const dots = ['rgba(255, 123, 98, 0.82)', 'rgba(255, 214, 102, 0.72)', 'rgba(159, 230, 217, 0.82)']
  dots.forEach((color, i) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x + 14 + i * 11, y + 17, 2.6, 0, Math.PI * 2)
    ctx.fill()
  })

  ctx.fillStyle = 'rgba(238, 243, 239, 0.48)'
  ctx.font = '500 10px "General Sans", Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('shadow — agent', x + 52, y + 17.5)

  const runW = 40
  const runH = 18
  const runX = x + w - runW - 10
  const runY = y + 8
  roundRect(ctx, runX, runY, runW, runH, 9)
  ctx.fillStyle = 'rgba(159, 230, 217, 0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(159, 230, 217, 0.3)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = 'rgba(216, 255, 247, 0.82)'
  ctx.font = '600 9px "General Sans", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('RUN', runX + runW / 2, runY + runH / 2 + 0.5)

  const lines = [
    { text: '> shadow.plan("quarterly deck")', at: 0.25, tone: 'rgba(238, 243, 239, 0.88)' },
    { text: '  reading screen …', at: 1.05, tone: 'rgba(238, 243, 239, 0.5)' },
    { text: '  opening slides', at: 2.1, tone: 'rgba(238, 243, 239, 0.5)' },
    { text: '  writing 6 slides', at: 3.2, tone: 'rgba(238, 243, 239, 0.5)' },
    { text: '✓ done · report ready', at: 4.7, tone: 'rgba(159, 230, 217, 0.9)' }
  ]

  const lineH = Math.max(17, Math.min(21, h * 0.075))
  let ly = y + 54
  let cursorX = x + 16
  let cursorY = ly

  ctx.font = '400 11px ui-monospace, "Cascadia Mono", "Roboto Mono", Menlo, monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  for (const line of lines) {
    const p = Math.max(0, Math.min(1, (local - line.at) / 0.65))
    if (p > 0) {
      const chars = Math.ceil(line.text.length * p)
      const partial = line.text.slice(0, chars)
      ctx.fillStyle = line.tone
      ctx.fillText(partial, x + 16, ly)
      cursorX = x + 16 + ctx.measureText(partial).width + 3
      cursorY = ly
    }
    ly += lineH
  }

  if (local < 7.6 && Math.sin(t * 8) > -0.25) {
    ctx.fillStyle = 'rgba(159, 230, 217, 0.82)'
    ctx.fillRect(cursorX, cursorY - 6, 6, 12)
  }

  const progress = Math.min(1, local / 6.4)
  const barY = y + h - 18
  ctx.fillStyle = 'rgba(238, 243, 239, 0.08)'
  ctx.fillRect(x + 16, barY, w - 32, 2)
  ctx.fillStyle = 'rgba(159, 230, 217, 0.72)'
  ctx.fillRect(x + 16, barY, (w - 32) * progress, 2)

  ctx.fillStyle = 'rgba(238, 243, 239, 0.3)'
  ctx.font = '500 9px "General Sans", Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('LOCAL-FIRST', x + 16, y + h - 30)
  ctx.textAlign = 'right'
  ctx.fillText(progress >= 1 ? 'DONE' : 'RUNNING', x + w - 16, y + h - 30)
}

function samplePath(local: number, points: Array<{ t: number; x: number; y: number }>) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!
    const b = points[i + 1]!
    if (local >= a.t && local <= b.t) {
      let u = (local - a.t) / Math.max(0.0001, b.t - a.t)
      u = u * u * (3 - 2 * u)
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
    }
  }
  return points[points.length - 1]!
}

function drawCursor(t: number, rect: { x: number; y: number; w: number; h: number }) {
  if (!ctx) return
  const local = t % cycle
  const runX = rect.x + rect.w - 30
  const runY = rect.y + 17

  const points = [
    { t: 0, x: W * 0.42, y: H * 0.72 },
    { t: 0.7, x: runX, y: runY },
    { t: 1.6, x: runX + 5, y: runY + 8 },
    { t: 3.4, x: W * 0.55, y: H * 0.6 },
    { t: 5.6, x: W * 0.46, y: H * 0.52 },
    { t: 8.6, x: W * 0.38, y: H * 0.68 },
    { t: cycle, x: W * 0.42, y: H * 0.72 }
  ]

  const c = samplePath(local, points)

  if (local >= 0.7 && local < 1.9) {
    const p = (local - 0.7) / 1.2
    ctx.save()
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.4 * (1 - p)})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(runX, runY, 4 + p * 30, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(runX, runY, 2 + p * 16, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  ctx.save()
  ctx.translate(c.x, c.y)
  ctx.shadowColor = 'rgba(216, 255, 247, 0.5)'
  ctx.shadowBlur = 12
  ctx.fillStyle = 'rgba(238, 253, 250, 0.95)'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 16)
  ctx.lineTo(4.6, 12)
  ctx.lineTo(8, 18.6)
  ctx.lineTo(11, 17)
  ctx.lineTo(7.6, 10.6)
  ctx.lineTo(13, 10.6)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawScan(t: number) {
  if (!ctx) return
  const y = ((t * 0.055) % 1) * H
  const band = ctx.createLinearGradient(0, y - 70, 0, y + 70)
  band.addColorStop(0, 'rgba(159, 230, 217, 0)')
  band.addColorStop(0.5, 'rgba(159, 230, 217, 0.055)')
  band.addColorStop(1, 'rgba(159, 230, 217, 0)')
  ctx.fillStyle = band
  ctx.fillRect(0, y - 70, W, 140)

  ctx.strokeStyle = 'rgba(159, 230, 217, 0.1)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(W, y)
  ctx.stroke()
}

function draw(t: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)

  const mobile = W < 760
  const scale = Math.min(W, H)
  const cx = W * (mobile ? 0.5 : 0.63) + pointer.x * 16
  const cy = H * (mobile ? 0.37 : 0.43) + pointer.y * 10
  const rx = mobile ? scale * 0.36 : Math.min(W * 0.21, scale * 0.34)
  const ry = rx * (mobile ? 0.62 : 0.5)

  drawCore(t, cx, cy, scale, mobile)
  drawLinks(t, cx, cy, rx, ry)
  drawNodes(t, cx, cy, rx, ry)

  if (!mobile) {
    const rect = terminalRect()
    drawTerminal(t, rect)
    drawCursor(t, rect)
  }

  drawScan(t)
}

function resize() {
  const el = stage.value
  if (!el || !sceneEl.value || !ctx) return
  W = Math.max(1, el.clientWidth)
  H = Math.max(1, el.clientHeight)
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  const cw = Math.floor(W * dpr)
  const ch = Math.floor(H * dpr)
  if (sceneEl.value.width !== cw || sceneEl.value.height !== ch) {
    sceneEl.value.width = cw
    sceneEl.value.height = ch
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
}

function onPointerMove(e: PointerEvent) {
  const el = stage.value
  if (!el) return
  const r = el.getBoundingClientRect()
  if (r.width < 1 || r.height < 1) return
  pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2))
  pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2))
}

function onPointerLeave() {
  pointer.tx = 0
  pointer.ty = 0
}

function onResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    resize()
    if (reduced) draw(4.9)
  }, 160)
}

useFrameLoop(
  (now) => {
    if (!ctx) return
    const t = (now - start) / 1000
    pointer.x += (pointer.tx - pointer.x) * 0.055
    pointer.y += (pointer.ty - pointer.y) * 0.055
    draw(t)
  },
  () => !reduced && visible
)

let sceneStarted = false

function initScene() {
  if (sceneStarted) return
  const el = sceneEl.value
  if (!el) return
  sceneStarted = true

  ctx = el.getContext('2d', { alpha: true })
  if (!ctx) return

  resize()
  start = performance.now()
  draw(reduced ? 4.9 : 0)

  const stageEl = stage.value
  if (stageEl && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        visible = !!entries[0]?.isIntersecting
      },
      { threshold: 0.01 }
    )
    observer.observe(stageEl)
  }

  if (!reduced) {
    stageEl?.addEventListener('pointermove', onPointerMove, { passive: true })
    stageEl?.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', onResize)
  }
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = stage.value
  if (!el || !('IntersectionObserver' in window)) {
    active.value = true
    return
  }

  const lazy = new IntersectionObserver(
    (entries) => {
      if (!entries[0]?.isIntersecting) return
      active.value = true
      lazy.disconnect()
    },
    { rootMargin: '120% 0px 120% 0px' }
  )
  lazy.observe(el)
})

watch(
  active,
  async (value) => {
    if (!value) return
    await nextTick()
    initScene()
  },
  { flush: 'post' }
)

onBeforeUnmount(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  observer?.disconnect()
  stage.value?.removeEventListener('pointermove', onPointerMove)
  stage.value?.removeEventListener('pointerleave', onPointerLeave)
  window.removeEventListener('resize', onResize)
  ctx = null
})
</script>

<template>
  <section id="shadow" class="shadow" aria-labelledby="shadow-title">
    <div ref="stage" class="shadow-stage">
      <div class="shadow-atmosphere" aria-hidden="true">
        <span class="shadow-bloom" />
        <span class="shadow-grid" />
        <span class="shadow-vignette" />
      </div>

      <canvas v-if="active" ref="sceneEl" class="shadow-scene" aria-hidden="true" />

      <div class="shadow-hud" aria-hidden="true">
        <span>{{ shadow.indicator }} / {{ shadow.kicker }}</span>
      </div>

      <div class="shadow-wordmark">
        <ParticleWordmark
          v-if="active"
          text="SHADOW"
          mode="section"
          :max-width-factor="0.88"
          :mobile-max-width-factor="0.84"
          :cap-desktop="32000"
          :cap-mobile="16000"
          :size-desktop="3.1"
          :size-mobile="2.8"
        />
      </div>

      <div class="shadow-copy">
        <p class="meta shadow-kicker">{{ shadow.kicker }}</p>
        <h2 id="shadow-title" class="shadow-title">
          <span class="sr-only">{{ shadow.title }} — </span>{{ shadow.headline }}
        </h2>
        <p class="shadow-body" data-reveal>{{ shadow.body }}</p>

        <div class="shadow-actions" data-reveal style="--d: 90ms">
          <a
            class="shadow-cta shadow-cta--primary"
            :href="profile.shadowStore"
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="STORE"
            data-magnetic
          >
            <span>{{ shadow.storeCta }}</span>
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
              <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
            </svg>
          </a>
          <a
            class="shadow-cta"
            :href="profile.shadow"
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
          >
            <span>{{ shadow.siteCta }}</span>
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="0.9" aria-hidden="true">
              <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
            </svg>
          </a>
        </div>

        <ul class="shadow-chips" data-reveal style="--d: 150ms">
          <li v-for="chip in shadow.chips" :key="chip">{{ chip }}</li>
        </ul>
      </div>

      <div class="shadow-foot" aria-hidden="true">
        <span>{{ shadow.foot }}</span>
        <span>MICROSOFT STORE · 2026</span>
      </div>
    </div>
  </section>
</template>
