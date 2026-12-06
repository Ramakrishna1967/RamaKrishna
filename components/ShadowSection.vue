<script setup lang="ts">
import { profile, shadow } from '~/data/content'

const sectionEl = ref<HTMLElement | null>(null)
const stage = ref<HTMLDivElement | null>(null)
const sceneEl = ref<HTMLCanvasElement | null>(null)
const active = ref(false)
const beatIndex = ref(0)

let ctx: CanvasRenderingContext2D | null = null
let W = 1
let H = 1
let dpr = 1
let start = 0
let visible = true
let reduced = false
let progress = 0
let lastBeat = -1
let observer: IntersectionObserver | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null

const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
const cursor = { x: 0, y: 0, init: false }
const ripple = { x: 0, y: 0, strength: 0 }

const agents = [
  { label: 'AGENT 01', role: 'RESEARCH', angle: 0.2, ring: 0.72, tools: ['BROWSER', 'FILES'] },
  { label: 'AGENT 02', role: 'BUILD', angle: 2.3, ring: 1.0, tools: ['TERMINAL', 'FILES'] },
  { label: 'AGENT 03', role: 'OPS', angle: 4.4, ring: 0.8, tools: ['CALENDAR', 'SLIDES'] }
] as const

const terminalScripts = [
  {
    title: 'shadow — deploy',
    lines: [
      '> shadow.deploy("research-agent")',
      '  provisioning tools …',
      '  agent online · local',
      '> shadow.deploy("build-agent")',
      '  agent online · local'
    ],
    left: 'MULTI-AGENT',
    right: 'DEPLOYING'
  },
  {
    title: 'shadow — customize',
    lines: [
      '> shadow.customize("research-agent")',
      '  tools: browser, files',
      '  policy: local-first',
      '  scope: desktop',
      '✓ agent configured'
    ],
    left: 'LOCAL-FIRST',
    right: 'CONFIGURED'
  },
  {
    title: 'shadow — run',
    lines: [
      '> shadow.run("build-agent")',
      '  reading screen …',
      '  writing 6 slides',
      '  agents in parallel: 3',
      '  syncing results …'
    ],
    left: '3 AGENTS',
    right: 'RUNNING'
  },
  {
    title: 'shadow — report',
    lines: [
      '> shadow.report()',
      '  research-agent ✓ done',
      '  build-agent ✓ done',
      '  ops-agent ✓ done',
      '✓ 3 agents · report ready'
    ],
    left: 'LOCAL-FIRST',
    right: 'DONE'
  }
] as const

const cycle = 13

function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value))
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3)
}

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

function readProgress() {
  if (reduced) return 1
  const el = sectionEl.value
  if (!el) return 0
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight || 1
  const total = Math.max(1, r.height - vh)
  return clamp(-r.top / total)
}

function beatLocal(value: number) {
  const float = value * shadow.beats.length
  const beat = Math.min(shadow.beats.length - 1, Math.floor(float))
  return { beat, local: clamp(float - beat) }
}

function statusFor(value: number) {
  if (value < 0.26) return { label: 'ONLINE', color: 'rgba(238, 243, 239, 0.55)' }
  if (value < 0.51) return { label: 'READY', color: 'rgba(159, 230, 217, 0.82)' }
  if (value < 0.76) return { label: 'RUNNING', color: 'rgba(216, 255, 247, 0.95)' }
  return { label: 'DONE', color: 'rgba(159, 230, 217, 0.95)' }
}

function agentPositions(t: number, cx: number, cy: number, rx: number, ry: number, mobile: boolean) {
  const list = mobile ? agents.slice(0, 2) : agents
  return list.map((agent, i) => {
    const spawnStart = 0.03 + i * 0.07
    const spawn = easeOutCubic(clamp((progress - spawnStart) / 0.15))
    const orbit = agent.angle + t * (0.07 + i * 0.01)
    const radius = agent.ring * (0.55 + 0.45 * spawn)
    return {
      ...agent,
      spawn,
      x: cx + Math.cos(orbit) * rx * radius * spawn,
      y: cy + Math.sin(orbit) * ry * radius * spawn,
      depth: 0.5 + 0.5 * Math.sin(orbit)
    }
  })
}

function drawOrchestrator(t: number, cx: number, cy: number, scale: number, mobile: boolean, deployed: number) {
  if (!ctx) return
  const r = scale * (mobile ? 0.034 : 0.026)
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.5)

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 4.6)
  glow.addColorStop(0, 'rgba(216, 255, 247, 0.5)')
  glow.addColorStop(0.24, 'rgba(159, 230, 217, 0.17)')
  glow.addColorStop(1, 'rgba(159, 230, 217, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(cx, cy, r * 4.6, 0, Math.PI * 2)
  ctx.fill()

  for (let i = 0; i < 3; i++) {
    const rr = r * (1.7 + i * 0.7) + Math.sin(t * 1.2 + i * 1.4) * 3
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.24 - i * 0.06})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(cx, cy, rr, 0, Math.PI * 2)
    ctx.stroke()
  }

  for (let i = 0; i < 3; i++) {
    const a = t * (0.42 + i * 0.16) + i * 2.1
    ctx.strokeStyle = `rgba(216, 255, 247, ${0.36 - i * 0.08})`
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(cx, cy, r * (1.26 + i * 0.26), a, a + 0.72)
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

  ctx.save()
  ctx.fillStyle = 'rgba(238, 243, 239, 0.5)'
  ctx.font = `600 ${mobile ? 8 : 9}px "General Sans", Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const label = `ORCHESTRATOR · ${deployed}/${mobile ? 2 : agents.length} AGENTS`
  ctx.fillText(label, cx, mobile ? cy - r * 3.9 : cy + r * 3.9)
  ctx.restore()
}

function drawLinks(t: number, cx: number, cy: number, nodes: ReturnType<typeof agentPositions>) {
  if (!ctx) return

  for (const node of nodes) {
    if (node.spawn < 0.02) continue

    const dx = node.x - cx
    const dy = node.y - cy
    const len = Math.hypot(dx, dy) || 1
    const px = -dy / len
    const py = dx / len
    const curve = 14 + node.depth * 16
    const mx = (cx + node.x) / 2 + px * curve
    const my = (cy + node.y) / 2 + py * curve
    const alpha = (0.08 + node.depth * 0.12) * node.spawn

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.quadraticCurveTo(mx, my, node.x, node.y)
    ctx.strokeStyle = `rgba(159, 230, 217, ${alpha})`
    ctx.lineWidth = 1
    ctx.setLineDash([3, 9])
    ctx.lineDashOffset = -t * (16 + node.depth * 22)
    ctx.stroke()
    ctx.setLineDash([])

    if (progress > 0.5) {
      for (let k = 0; k < 2; k++) {
        const u = (t * 0.2 + k * 0.5 + node.angle * 0.18) % 1
        const qx = (1 - u) * (1 - u) * cx + 2 * (1 - u) * u * mx + u * u * node.x
        const qy = (1 - u) * (1 - u) * cy + 2 * (1 - u) * u * my + u * u * node.y
        ctx.fillStyle = `rgba(216, 255, 247, ${(0.18 + node.depth * 0.34) * node.spawn})`
        ctx.beginPath()
        ctx.arc(qx, qy, 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    ctx.restore()
  }
}

function drawAgents(t: number, nodes: ReturnType<typeof agentPositions>, mobile: boolean) {
  if (!ctx) return

  const nw = mobile ? Math.min(112, W * 0.27) : Math.max(112, Math.min(150, W * 0.1))
  const nh = nw * 0.46
  const labelSize = Math.max(8, nw * 0.074)
  const status = statusFor(progress)
  const toolsLit = progress > 0.24

  for (const node of nodes) {
    if (node.spawn < 0.04) continue

    ctx.save()
    ctx.translate(node.x, node.y)
    ctx.globalAlpha = 0.25 + node.spawn * 0.75

    if (node.spawn < 0.98) {
      const p = 1 - node.spawn
      ctx.strokeStyle = `rgba(159, 230, 217, ${0.4 * p})`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(0, 0, nw * 0.5 + p * nw * 1.1, 0, Math.PI * 2)
      ctx.stroke()
    }

    roundRect(ctx, -nw / 2, -nh / 2, nw, nh, 8)
    ctx.fillStyle = `rgba(4, 16, 17, ${0.66 + node.depth * 0.2})`
    ctx.fill()
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.16 + node.depth * 0.2})`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = `rgba(159, 230, 217, ${0.42 + node.depth * 0.4})`
    ctx.beginPath()
    ctx.arc(-nw / 2 + 10, -nh / 2 + 13, 2.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = `rgba(238, 243, 239, ${0.55 + node.depth * 0.4})`
    ctx.font = `600 ${labelSize}px "General Sans", Arial, sans-serif`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(node.label, -nw / 2 + 18, -nh / 2 + 13)

    ctx.fillStyle = status.color
    ctx.font = `600 ${Math.max(7, labelSize * 0.78)}px "General Sans", Arial, sans-serif`
    ctx.textAlign = 'right'
    ctx.fillText(status.label, nw / 2 - 10, -nh / 2 + 13)

    ctx.fillStyle = 'rgba(238, 243, 239, 0.36)'
    ctx.font = `500 ${Math.max(7, labelSize * 0.86)}px "General Sans", Arial, sans-serif`
    ctx.textAlign = 'left'
    ctx.fillText(node.role, -nw / 2 + 10, -nh / 2 + 29)

    ctx.fillStyle = 'rgba(159, 230, 217, 0.42)'
    ctx.textAlign = 'right'
    ctx.fillText('LOCAL', nw / 2 - 10, -nh / 2 + 29)

    let tx = -nw / 2
    const chipH = Math.max(13, nw * 0.12)
    const chipFont = Math.max(6.5, labelSize * 0.66)
    for (const tool of node.tools) {
      ctx.font = `500 ${chipFont}px "General Sans", Arial, sans-serif`
      const tw = ctx.measureText(tool).width + 12
      roundRect(ctx, tx, nh / 2 + 6, tw, chipH, chipH / 2)
      ctx.fillStyle = toolsLit ? 'rgba(159, 230, 217, 0.14)' : 'rgba(238, 243, 239, 0.04)'
      ctx.fill()
      ctx.strokeStyle = toolsLit ? 'rgba(159, 230, 217, 0.36)' : 'rgba(238, 243, 239, 0.1)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = toolsLit ? 'rgba(216, 255, 247, 0.85)' : 'rgba(238, 243, 239, 0.28)'
      ctx.textAlign = 'center'
      ctx.fillText(tool, tx + tw / 2, nh / 2 + 6 + chipH / 2)
      tx += tw + 5
    }

    ctx.restore()
  }
}

function terminalRect() {
  const w = Math.min(W * 0.29, 440)
  const h = Math.min(H * 0.26, 250)
  return { x: W * 0.96 - w, y: H * 0.9 - h, w, h }
}

function drawTerminal(t: number, rect: { x: number; y: number; w: number; h: number }, local: number) {
  if (!ctx) return
  const { x, y, w, h } = rect
  const script = terminalScripts[Math.min(terminalScripts.length - 1, beatIndex.value)]!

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
  ctx.fillText(script.title, x + 52, y + 17.5)

  const runW = 40
  const runH = 18
  const runX = x + w - runW - 10
  const runY = y + 8
  roundRect(ctx, runX, runY, runW, runH, 9)
  ctx.fillStyle = progress >= 0.5 ? 'rgba(159, 230, 217, 0.24)' : 'rgba(159, 230, 217, 0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(159, 230, 217, 0.3)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = 'rgba(216, 255, 247, 0.82)'
  ctx.font = '600 9px "General Sans", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(progress >= 0.5 ? 'LIVE' : 'RUN', runX + runW / 2, runY + runH / 2 + 0.5)

  const lineH = Math.max(17, Math.min(21, h * 0.075))
  let ly = y + 54
  let cursorX = x + 16
  let cursorY = ly

  ctx.font = '400 11px ui-monospace, "Cascadia Mono", "Roboto Mono", Menlo, monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  script.lines.forEach((line, i) => {
    const at = 0.06 + i * 0.15
    const p = clamp((local - at) / 0.12)
    if (p > 0) {
      const chars = Math.ceil(line.length * p)
      const partial = line.slice(0, chars)
      const done = line.startsWith('✓')
      ctx.fillStyle = done ? 'rgba(159, 230, 217, 0.92)' : i === 0 ? 'rgba(238, 243, 239, 0.88)' : 'rgba(238, 243, 239, 0.5)'
      ctx.fillText(partial, x + 16, ly)
      cursorX = x + 16 + ctx.measureText(partial).width + 3
      cursorY = ly
    }
    ly += lineH
  })

  if (local < 0.98 && Math.sin(t * 8) > -0.25) {
    ctx.fillStyle = 'rgba(159, 230, 217, 0.82)'
    ctx.fillRect(cursorX, cursorY - 6, 6, 12)
  }

  const barY = y + h - 18
  ctx.fillStyle = 'rgba(238, 243, 239, 0.08)'
  ctx.fillRect(x + 16, barY, w - 32, 2)
  ctx.fillStyle = 'rgba(159, 230, 217, 0.72)'
  ctx.fillRect(x + 16, barY, (w - 32) * progress, 2)

  ctx.fillStyle = 'rgba(238, 243, 239, 0.3)'
  ctx.font = '500 9px "General Sans", Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(script.left, x + 16, y + h - 30)
  ctx.textAlign = 'right'
  ctx.fillText(script.right, x + w - 16, y + h - 30)
}

function drawCursor(dt: number, rect: { x: number; y: number; w: number; h: number }, nodes: ReturnType<typeof agentPositions>, beat: number) {
  if (!ctx) return

  const first = nodes[0]
  const second = nodes[1]
  let tx = rect.x + rect.w - 30
  let ty = rect.y + 17

  if (beat === 1 && first) {
    tx = first.x
    ty = first.y
  } else if (beat === 2 && second) {
    tx = second.x
    ty = second.y
  } else if (beat === 3) {
    tx = rect.x + rect.w * 0.5
    ty = rect.y + rect.h * 0.55
  }

  if (reduced || !cursor.init) {
    cursor.x = tx
    cursor.y = ty
    cursor.init = true
  } else {
    const ease = Math.min(1, dt / 180)
    cursor.x += (tx - cursor.x) * ease
    cursor.y += (ty - cursor.y) * ease
  }

  if (ripple.strength > 0.01) {
    const p = 1 - ripple.strength
    ctx.save()
    ctx.strokeStyle = `rgba(159, 230, 217, ${0.4 * ripple.strength})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(ripple.x, ripple.y, 4 + p * 34, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(ripple.x, ripple.y, 2 + p * 18, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  ctx.save()
  ctx.translate(cursor.x, cursor.y)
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

function draw(t: number, dt: number, local: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)

  const mobile = W < 760
  const scale = Math.min(W, H)
  const cx = W * (mobile ? 0.5 : 0.66) + pointer.x * 14
  const cy = H * (mobile ? 0.34 : 0.5) + pointer.y * 9
  const rx = mobile ? scale * 0.24 : Math.min(W * 0.16, scale * 0.28)
  const ry = rx * (mobile ? 0.5 : 0.38)

  const nodes = agentPositions(t, cx, cy, rx, ry, mobile)
  const deployed = nodes.filter((node) => node.spawn > 0.9).length

  drawOrchestrator(t, cx, cy, scale, mobile, deployed)
  drawLinks(t, cx, cy, nodes)
  drawAgents(t, nodes, mobile)

  if (!mobile) {
    const rect = terminalRect()
    drawTerminal(t, rect, local)
    drawCursor(dt, rect, nodes, beatIndex.value)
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
    if (reduced) draw(4.9, 16, 1)
  }, 160)
}

function setStageVars(value: number, local: number) {
  const el = stage.value
  if (!el) return
  el.style.setProperty('--shadow-progress', value.toFixed(4))
  el.style.setProperty('--shadow-local', local.toFixed(4))
}

function syncBeat(value: number) {
  const next = Math.min(shadow.beats.length - 1, Math.floor(value * shadow.beats.length))
  if (next === lastBeat) return
  lastBeat = next
  beatIndex.value = next
  if (!reduced) {
    ripple.x = cursor.x
    ripple.y = cursor.y
    ripple.strength = 1
  }
}

useFrameLoop(
  (now, dt) => {
    if (!ctx) return
    const t = (now - start) / 1000
    progress = readProgress()
    const { local } = beatLocal(progress)
    syncBeat(progress)
    setStageVars(progress, local)
    ripple.strength = Math.max(0, ripple.strength - dt / 700)
    pointer.x += (pointer.tx - pointer.x) * 0.055
    pointer.y += (pointer.ty - pointer.y) * 0.055
    draw(t, dt, local)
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
  progress = readProgress()
  const { local } = beatLocal(progress)
  syncBeat(progress)
  setStageVars(progress, local)
  draw(reduced ? 4.9 : 0, 16, reduced ? 1 : local)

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
  <section id="shadow" ref="sectionEl" class="shadow" aria-labelledby="shadow-title">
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
          text="SHADOW"
          mode="section"
          lazy
          :max-width-factor="0.88"
          :mobile-max-width-factor="0.84"
          :cap-desktop="32000"
          :cap-mobile="16000"
          :size-desktop="3.1"
          :size-mobile="2.8"
        />
      </div>

      <div class="shadow-rail" aria-hidden="true">
        <ol class="shadow-beats">
          <li
            v-for="(beat, i) in shadow.beats"
            :key="beat.index"
            :class="{ 'is-active': beatIndex === i, 'is-done': beatIndex > i }"
          >
            <span class="shadow-beats__index">{{ beat.index }}</span>
            <span class="shadow-beats__body">
              <span class="shadow-beats__label">{{ beat.label }}</span>
            </span>
            <span class="shadow-beats__tick"><i /></span>
          </li>
        </ol>
        <div class="shadow-progress"><i /></div>
        <p class="shadow-beat-caption">{{ shadow.beats[beatIndex]?.caption }}</p>
      </div>

      <div class="shadow-copy">
        <p class="meta shadow-kicker">{{ shadow.kicker }}</p>
        <p class="meta shadow-step">
          <span>{{ shadow.beats[beatIndex]?.index }}</span> {{ shadow.beats[beatIndex]?.label }}
        </p>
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
