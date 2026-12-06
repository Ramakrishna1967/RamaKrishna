<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    text?: string
    mode?: 'hero' | 'section'
    maxWidthFactor?: number
    mobileMaxWidthFactor?: number
    capDesktop?: number
    capMobile?: number
    sizeDesktop?: number
    sizeMobile?: number
    lazy?: boolean
  }>(),
  {
    text: 'RAMA KRISHNA',
    mode: 'hero',
    maxWidthFactor: 0.94,
    mobileMaxWidthFactor: 0.92,
    capDesktop: 48000,
    capMobile: 24000,
    sizeDesktop: 3.3,
    sizeMobile: 3.0,
    lazy: false
  }
)

const holder = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const failed = ref(false)
const loaded = useState('loaded', () => false)

let gl: WebGLRenderingContext | null = null
let program: WebGLProgram | null = null
let buffers: WebGLBuffer[] = []
let count = 0

let uRes: WebGLUniformLocation | null = null
let uDpr: WebGLUniformLocation | null = null
let uTime: WebGLUniformLocation | null = null
let uReveal: WebGLUniformLocation | null = null
let uDissolve: WebGLUniformLocation | null = null
let uPointer: WebGLUniformLocation | null = null
let uPointerAmt: WebGLUniformLocation | null = null
let uClick: WebGLUniformLocation | null = null
let uSize: WebGLUniformLocation | null = null
let uDistort: WebGLUniformLocation | null = null

let start = 0
let W = 1
let H = 1
let dpr = 1
let reveal = 0
let revealStartAt = 0
let revealTriggered = false
let dissolve = 0
let lastScroll = 0
let scrollBoost = 0
let clickStrength = 0
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let observer: IntersectionObserver | null = null
let reduced = false
let visible = true

const pointer = { x: 0, y: 0, tx: 0, ty: 0, amt: 0, targetAmt: 0 }
const clickPos = { x: 0, y: 0 }

const vertexSource = `
attribute vec2 aPos;
attribute vec3 aRand;
attribute float aSeed;
attribute float aScale;

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uReveal;
uniform float uDissolve;
uniform vec2 uPointer;
uniform float uPointerAmt;
uniform vec3 uClick;
uniform float uSize;
uniform float uDistort;

varying float vAlpha;

void main() {
  vec2 pos = aPos;

  // staggered assemble from scattered space
  float delay = aSeed * 0.35;
  float prog = clamp((uReveal - delay) / 0.65, 0.0, 1.0);
  prog = 1.0 - pow(1.0 - prog, 3.0);

  vec2 scatter = pos + (vec2(aRand.x, aRand.y) - 0.5) * 2.0 * (60.0 + aRand.z * 260.0);
  pos = mix(scatter, pos, prog);

  // faint idle shimmer — enough to feel alive, small enough to stay solid
  float t = uTime * (0.5 + aRand.y * 0.9);
  pos.x += sin(t + aSeed * 6.2831) * (0.25 + aRand.z * 0.85) * prog;
  pos.y += cos(t * 1.13 + aSeed * 9.0) * (0.25 + aRand.x * 0.85) * prog;

  // scroll/pointer turbulence — a visible warp that stays subtle at rest
  float wob = sin(pos.x * 0.019 + uTime * 0.85 + aSeed * 6.2831)
            * cos(pos.y * 0.023 - uTime * 0.62 + aRand.x * 6.2831);
  float wob2 = sin((pos.x + pos.y) * 0.011 - uTime * 0.48 + aRand.y * 6.2831);
  pos += vec2(wob, wob2) * uDistort * (4.0 + aRand.z * 22.0) * prog;

  // pointer: local push + swirl
  vec2 d = pos - uPointer;
  float dist = length(d);
  float force = smoothstep(150.0, 0.0, dist) * uPointerAmt;
  vec2 dir = normalize(d + vec2(0.0001));
  pos += dir * force * 44.0;
  pos += vec2(-dir.y, dir.x) * force * 26.0;

  // click: radial burst from the click point
  vec2 cd = pos - uClick.xy;
  vec2 cdir = normalize(cd + vec2(0.0001));
  pos += cdir * uClick.z * (60.0 + aRand.z * 160.0);
  pos += vec2(-cdir.y, cdir.x) * uClick.z * 26.0;

  // dissolve: scatter outward and drift down
  pos += (vec2(aRand.x, aRand.y) - 0.5) * 2.0 * uDissolve * (50.0 + aRand.z * 220.0);
  pos.y -= uDissolve * (18.0 + aRand.x * 54.0);

  vec2 clip = pos / (uRes * 0.5);
  gl_Position = vec4(clip, 0.0, 1.0);

  float twinkle = 0.9 + 0.1 * sin(uTime * 2.1 + aSeed * 41.0);
  vAlpha = (0.78 + aRand.y * 0.22) * prog * (1.0 - uDissolve * 0.85) * twinkle;

  gl_PointSize = uSize * uDpr * aScale * (0.72 + prog * 0.5) * (1.0 + uDissolve * 0.5);
}
`

const fragmentSource = `
precision highp float;
varying float vAlpha;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.34, d) * vAlpha;
  gl_FragColor = vec4(0.975, 0.995, 0.985, a);
}
`

function compile(type: number, source: string) {
  if (!gl) return null
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function fitText(ctx: CanvasRenderingContext2D, lines: string[], maxWidth: number, maxSize: number) {
  const probe = 100
  const font = (size: number) => `700 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`
  ctx.font = font(probe)
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = `${Math.round(-probe * 0.045)}px`
  let widest = 1
  for (const line of lines) widest = Math.max(widest, ctx.measureText(line).width)
  return Math.min((maxWidth / widest) * probe, maxSize)
}

function disposeBuffers() {
  if (!gl) return
  for (const b of buffers) gl.deleteBuffer(b)
  buffers = []
  count = 0
}

function buildParticles() {
  if (!gl || !program) return
  const el = holder.value
  if (!el) return

  W = Math.max(1, el.clientWidth)
  H = Math.max(1, el.clientHeight)
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)

  const mobile = W < 760
  const words = props.text.trim().split(/\s+/)
  const lines = mobile && words.length > 1 ? words : [props.text]

  const off = document.createElement('canvas')
  off.width = Math.floor(W)
  off.height = Math.floor(H)
  const ctx = off.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    failed.value = true
    return
  }

  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const maxWidth = W * (mobile ? props.mobileMaxWidthFactor : props.maxWidthFactor)
  const maxSize = H * (mobile ? 0.46 : 0.92)
  const size = Math.floor(fitText(ctx, lines, maxWidth, maxSize))
  ctx.font = `700 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = `${Math.round(-size * 0.045)}px`

  const lineHeight = size * 0.82
  const total = (lines.length - 1) * lineHeight
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, H / 2 - total / 2 + i * lineHeight)
  })

  const data = ctx.getImageData(0, 0, off.width, off.height).data
  const coords: number[] = []
  for (let y = 0; y < off.height; y++) {
    for (let x = 0; x < off.width; x++) {
      if (data[(y * off.width + x) * 4 + 3] > 96) coords.push(x, y)
    }
  }

  const rawCount = Math.floor(coords.length / 2)
  if (!rawCount) {
    failed.value = true
    return
  }

  const cap = mobile ? props.capMobile : props.capDesktop
  const n = Math.min(rawCount, cap)
  const stride = rawCount / n

  const posArr = new Float32Array(n * 2)
  const randArr = new Float32Array(n * 3)
  const seedArr = new Float32Array(n)
  const scaleArr = new Float32Array(n)

  for (let k = 0; k < n; k++) {
    const i = Math.min(rawCount - 1, Math.floor(k * stride))
    const x = coords[i * 2]!
    const y = coords[i * 2 + 1]!
    posArr[k * 2] = x - W / 2 + (Math.random() - 0.5) * 1.6
    posArr[k * 2 + 1] = H / 2 - y + (Math.random() - 0.5) * 1.6
    randArr[k * 3] = Math.random()
    randArr[k * 3 + 1] = Math.random()
    randArr[k * 3 + 2] = Math.random()
    seedArr[k] = Math.random()
    scaleArr[k] = 0.8 + Math.random() * 0.4
  }

  disposeBuffers()

  const attrs: Array<{ name: string; data: Float32Array; size: number }> = [
    { name: 'aPos', data: posArr, size: 2 },
    { name: 'aRand', data: randArr, size: 3 },
    { name: 'aSeed', data: seedArr, size: 1 },
    { name: 'aScale', data: scaleArr, size: 1 }
  ]

  for (const attr of attrs) {
    const buf = gl.createBuffer()
    if (!buf) {
      failed.value = true
      return
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, attr.data, gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(program, attr.name)
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, attr.size, gl.FLOAT, false, 0, 0)
    }
    buffers.push(buf)
  }
  count = n

  gl.uniform1f(uSize, mobile ? props.sizeMobile : props.sizeDesktop)

  resize()

  if (reduced) {
    reveal = 1
    dissolve = 0
    draw(performance.now(), 16.7)
  }
}

function resize() {
  if (!gl || !canvasEl.value) return
  const el = holder.value
  if (!el) return
  W = Math.max(1, el.clientWidth)
  H = Math.max(1, el.clientHeight)
  const cw = Math.floor(W * dpr)
  const ch = Math.floor(H * dpr)
  if (canvasEl.value.width !== cw || canvasEl.value.height !== ch) {
    canvasEl.value.width = cw
    canvasEl.value.height = ch
    gl.viewport(0, 0, cw, ch)
  }
  gl.uniform2f(uRes, W, H)
  gl.uniform1f(uDpr, dpr)
}

function updateHeroMotion(time: number, dt: number) {
  if (loaded.value) {
    if (!revealStartAt) revealStartAt = time + 220
    if (time > revealStartAt) {
      const p = Math.min(1, (time - revealStartAt) / 1500)
      reveal = p * p * (3 - 2 * p)
    }
  }

  const target = Math.min(1, (window.scrollY || 0) / Math.max(1, window.innerHeight * 0.92))
  dissolve += (target - dissolve) * Math.min(1, dt / 130)
}

function updateSectionMotion(time: number, dt: number) {
  const el = holder.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight || 1

  if (!revealTriggered && r.top < vh * 0.9 && r.bottom > vh * 0.08) {
    revealTriggered = true
    revealStartAt = time + 160
  }

  if (revealTriggered && revealStartAt && time > revealStartAt) {
    const p = Math.min(1, (time - revealStartAt) / 1400)
    reveal = p * p * (3 - 2 * p)
  }

  const target = r.top < 0 ? Math.min(1, -r.top / (vh * 0.72)) : 0
  dissolve += (target - dissolve) * Math.min(1, dt / 160)
}

function draw(time: number, dt: number) {
  if (!gl || !program || !count) return
  const t = (time - start) / 1000
  const step = Math.min(3, Math.max(0.25, dt / 16.7))

  if (reduced) {
    reveal = 1
    dissolve = 0
  } else if (props.mode === 'section') {
    updateSectionMotion(time, dt)
  } else {
    updateHeroMotion(time, dt)
  }

  scrollBoost *= Math.pow(0.86, step)
  const dis = Math.min(1, dissolve + (props.mode === 'hero' ? scrollBoost * 0.35 : 0))

  pointer.x += (pointer.tx - pointer.x) * (1 - Math.pow(0.86, step))
  pointer.y += (pointer.ty - pointer.y) * (1 - Math.pow(0.86, step))
  pointer.amt += (pointer.targetAmt - pointer.amt) * (1 - Math.pow(0.9, step))
  clickStrength = Math.max(0, clickStrength - dt / 700)

  gl.uniform1f(uTime, t)
  gl.uniform1f(uReveal, reveal)
  gl.uniform1f(uDissolve, dis)
  gl.uniform2f(uPointer, pointer.x, pointer.y)
  gl.uniform1f(uPointerAmt, pointer.amt)
  gl.uniform3f(uClick, clickPos.x, clickPos.y, clickStrength)
  gl.uniform1f(
    uDistort,
    reduced ? 0 : Math.min(1, 0.12 + scrollBoost * 0.85 + pointer.amt * 0.18 + clickStrength * 0.55)
  )

  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.POINTS, 0, count)
}

function toLocal(clientX: number, clientY: number) {
  const el = holder.value
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width < 1 || r.height < 1) return null
  return {
    x: clientX - r.left - r.width / 2,
    y: r.height / 2 - (clientY - r.top),
    inside:
      clientX >= r.left - 40 &&
      clientX <= r.right + 40 &&
      clientY >= r.top - 40 &&
      clientY <= r.bottom + 40
  }
}

function onPointerMove(e: PointerEvent) {
  if (!visible) return
  const p = toLocal(e.clientX, e.clientY)
  if (!p) return
  pointer.tx = p.x
  pointer.ty = p.y
  pointer.targetAmt = p.inside ? 1 : 0
}

function onPointerLeave() {
  pointer.targetAmt = 0
}

function onPointerDown(e: PointerEvent) {
  const p = toLocal(e.clientX, e.clientY)
  if (!p || !visible || !p.inside) return
  clickPos.x = p.x
  clickPos.y = p.y
  clickStrength = 1
}

function onScroll() {
  const y = window.scrollY || 0
  const delta = Math.abs(y - lastScroll)
  lastScroll = y
  if (delta < 40) scrollBoost = Math.max(scrollBoost, Math.min(delta / 90, 1))
}

function scheduleRebuild() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    buildParticles()
  }, 200)
}

function onResize() {
  pointer.targetAmt = 0
  resize()
  scheduleRebuild()
}

useFrameLoop(
  (now, dt) => draw(now, dt),
  () => !reduced && visible && (props.mode === 'section' || loaded.value)
)

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Defer the WebGL context until the wordmark is near the viewport.
  // The markup (canvas + text fallback) still renders server-side, so
  // no-JS visitors get the readable fallback instead of empty space.
  if (props.lazy && holder.value && 'IntersectionObserver' in window) {
    const gate = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        gate.disconnect()
        init()
      },
      { rootMargin: '120% 0px 120% 0px' }
    )
    gate.observe(holder.value)
    return
  }

  init()
})

async function init() {
  const el = canvasEl.value
  if (!el) {
    failed.value = true
    return
  }

  gl = el.getContext('webgl', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  })
  if (!gl) {
    failed.value = true
    return
  }

  const vs = compile(gl.VERTEX_SHADER, vertexSource)
  const fs = compile(gl.FRAGMENT_SHADER, fragmentSource)
  if (!vs || !fs) {
    failed.value = true
    return
  }

  program = gl.createProgram()
  if (!program) {
    failed.value = true
    return
  }
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    failed.value = true
    return
  }
  gl.useProgram(program)

  uRes = gl.getUniformLocation(program, 'uRes')
  uDpr = gl.getUniformLocation(program, 'uDpr')
  uTime = gl.getUniformLocation(program, 'uTime')
  uReveal = gl.getUniformLocation(program, 'uReveal')
  uDissolve = gl.getUniformLocation(program, 'uDissolve')
  uPointer = gl.getUniformLocation(program, 'uPointer')
  uPointerAmt = gl.getUniformLocation(program, 'uPointerAmt')
  uClick = gl.getUniformLocation(program, 'uClick')
  uSize = gl.getUniformLocation(program, 'uSize')
  uDistort = gl.getUniformLocation(program, 'uDistort')

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)

  try {
    await Promise.race([
      document.fonts?.load('700 120px "General Sans"'),
      new Promise((resolve) => setTimeout(resolve, 1500))
    ])
  } catch {
    /* fallback face is fine */
  }

  start = performance.now()
  buildParticles()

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

  if (!reduced) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('resize', onResize)
    holderEl?.addEventListener('pointerleave', onPointerLeave)

    window.addEventListener('scroll', onScroll, { passive: true })

    const nuxtApp = useNuxtApp() as any
    const lenis = nuxtApp.$lenis
    if (lenis?.on) {
      const handler = ({ velocity }: { velocity: number }) => {
        scrollBoost = Math.max(scrollBoost, Math.min(Math.abs(velocity) / 45, 1))
      }
      lenis.on('scroll', handler)
    }
  }

  document.fonts?.ready.then(() => scheduleRebuild())
}

onBeforeUnmount(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  observer?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  holder.value?.removeEventListener('pointerleave', onPointerLeave)
  if (gl) {
    disposeBuffers()
    if (program) gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  gl = null
  program = null
})
</script>

<template>
  <div ref="holder" class="particle-wordmark" :class="`particle-wordmark--${props.mode}`" aria-hidden="true">
    <canvas ref="canvasEl" class="particle-wordmark__canvas" :data-wordmark="props.mode" />
    <span class="particle-wordmark__fallback" :class="{ 'is-visible': failed }">{{ props.text }}</span>
  </div>
</template>
