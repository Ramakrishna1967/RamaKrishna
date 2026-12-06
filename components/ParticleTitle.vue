<script setup lang="ts">
const props = withDefaults(defineProps<{ text?: string }>(), { text: 'RAMA KRISHNA' })

const holder = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const failed = ref(false)
const loaded = useState('loaded', () => false)

let gl: WebGLRenderingContext | null = null
let program: WebGLProgram | null = null
let buffer: WebGLBuffer | null = null
let texture: WebGLTexture | null = null

let uRes: WebGLUniformLocation | null = null
let uTime: WebGLUniformLocation | null = null
let uReveal: WebGLUniformLocation | null = null
let uDissolve: WebGLUniformLocation | null = null
let uPointer: WebGLUniformLocation | null = null
let uPointerAmt: WebGLUniformLocation | null = null
let uClick: WebGLUniformLocation | null = null

let start = 0
let W = 1
let H = 1
let dpr = 1
let reveal = 0
let revealStartAt = 0
let dissolve = 0
let lastScroll = 0
let scrollBoost = 0
let clickStrength = 0
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let observer: IntersectionObserver | null = null
let reduced = false
let visible = true

const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, amt: 0, targetAmt: 0 }
const clickPos = { x: 0.5, y: 0.5 }

const vertexSource = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const fragmentSource = `
precision highp float;

uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uTime;
uniform float uReveal;
uniform float uDissolve;
uniform vec2 uPointer;
uniform float uPointerAmt;
uniform vec3 uClick;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    v += amp * noise(p);
    p = p * 2.03 + vec2(19.7, 7.3);
    amp *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float a = texture2D(uTex, uv).a;
  if (a <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float aspect = uRes.x / max(uRes.y, 1.0);

  float n = fbm(uv * vec2(4.1 * aspect, 4.1) + vec2(uTime * 0.045, -uTime * 0.032));
  float speck = noise(gl_FragCoord.xy * 0.62 + fract(uTime * 0.6) * 97.0);
  float field = n * 0.6 + speck * 0.4;

  float erode = (1.0 - uReveal) * 1.3 + uDissolve * 1.4;
  erode += 0.045 * (0.5 + 0.5 * sin(uTime * 0.42 + n * 4.2));

  vec2 pd = (uv - uPointer) * vec2(aspect, 1.0);
  erode += exp(-dot(pd, pd) * 24.0) * 0.75 * uPointerAmt;

  vec2 cd = (uv - uClick.xy) * vec2(aspect, 1.0);
  float ring = exp(-pow(length(cd) - 0.10 * (1.0 - uClick.z), 2.0) * 220.0) * uClick.z;
  erode += ring * 1.15;

  float mask = smoothstep(erode - 0.05, erode + 0.05, field);
  float alpha = a * mask;
  if (alpha <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float grain = hash(gl_FragCoord.xy + fract(uTime) * 311.0);
  vec3 col = vec3(0.975, 0.995, 0.985) * (0.92 + grain * 0.14);

  gl_FragColor = vec4(col, alpha);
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

function buildTexture() {
  if (!gl) return
  const el = holder.value
  if (!el) return

  W = Math.max(1, el.clientWidth)
  H = Math.max(1, el.clientHeight)
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)

  const mobile = W < 760
  const lines = mobile ? ['RAMA', 'KRISHNA'] : ['RAMA KRISHNA']
  const off = document.createElement('canvas')
  off.width = Math.floor(W * dpr)
  off.height = Math.floor(H * dpr)
  const ctx = off.getContext('2d')
  if (!ctx) {
    failed.value = true
    return
  }

  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const maxWidth = W * (mobile ? 0.99 : 1.08)
  const maxSize = H * (mobile ? 0.46 : 0.92)
  const size = Math.floor(fitText(ctx, lines, maxWidth, maxSize))
  ctx.font = `700 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = `${Math.round(-size * 0.045)}px`

  const lineHeight = size * 0.82
  const total = (lines.length - 1) * lineHeight
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, H / 2 - total / 2 + i * lineHeight)
  })

  if (!texture) texture = gl.createTexture()
  if (!texture) {
    failed.value = true
    return
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  resize()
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
    gl.uniform2f(uRes, cw, ch)
  }
}

function draw(time: number, dt: number) {
  if (!gl || !program) return
  const t = (time - start) / 1000
  const step = Math.min(3, Math.max(0.25, dt / 16.7))

  if (loaded.value && !reduced) {
    if (!revealStartAt) revealStartAt = time + 220
    if (time > revealStartAt) {
      const p = Math.min(1, (time - revealStartAt) / 1500)
      reveal = p * p * (3 - 2 * p)
    }
  }
  if (reduced) reveal = 1

  const target = Math.min(1, (window.scrollY || 0) / Math.max(1, window.innerHeight * 0.92))
  dissolve += (target - dissolve) * Math.min(1, dt / 130)
  scrollBoost *= Math.pow(0.86, step)
  const erodeAmt = Math.min(1, dissolve + scrollBoost * 0.35)

  pointer.x += (pointer.tx - pointer.x) * (1 - Math.pow(0.86, step))
  pointer.y += (pointer.ty - pointer.y) * (1 - Math.pow(0.86, step))
  pointer.amt += (pointer.targetAmt - pointer.amt) * (1 - Math.pow(0.9, step))
  clickStrength = Math.max(0, clickStrength - dt / 700)

  gl.uniform1f(uTime, t)
  gl.uniform1f(uReveal, reveal)
  gl.uniform1f(uDissolve, erodeAmt)
  gl.uniform2f(uPointer, pointer.x, pointer.y)
  gl.uniform1f(uPointerAmt, pointer.amt)
  gl.uniform3f(uClick, clickPos.x, clickPos.y, clickStrength)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
}

function toUv(clientX: number, clientY: number) {
  const el = holder.value
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width < 1 || r.height < 1) return null
  return { x: (clientX - r.left) / r.width, y: 1 - (clientY - r.top) / r.height }
}

function onPointerMove(e: PointerEvent) {
  if (!visible) return
  const uv = toUv(e.clientX, e.clientY)
  if (!uv) return
  const inside = uv.x > -0.05 && uv.x < 1.05 && uv.y > -0.05 && uv.y < 1.05
  pointer.tx = uv.x
  pointer.ty = uv.y
  pointer.targetAmt = inside ? 1 : 0
}

function onPointerLeave() {
  pointer.targetAmt = 0
}

function onPointerDown(e: PointerEvent) {
  const uv = toUv(e.clientX, e.clientY)
  if (!uv || !visible) return
  if (uv.x < 0 || uv.x > 1 || uv.y < 0 || uv.y > 1) return
  clickPos.x = uv.x
  clickPos.y = uv.y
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
    buildTexture()
  }, 200)
}

function onResize() {
  pointer.targetAmt = 0
  scheduleRebuild()
}

useFrameLoop(
  (now, dt) => draw(now, dt),
  () => !reduced && visible && loaded.value
)

onMounted(async () => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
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

  buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)

  uRes = gl.getUniformLocation(program, 'uRes')
  uTime = gl.getUniformLocation(program, 'uTime')
  uReveal = gl.getUniformLocation(program, 'uReveal')
  uDissolve = gl.getUniformLocation(program, 'uDissolve')
  uPointer = gl.getUniformLocation(program, 'uPointer')
  uPointerAmt = gl.getUniformLocation(program, 'uPointerAmt')
  uClick = gl.getUniformLocation(program, 'uClick')

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

  try {
    await Promise.race([
      document.fonts?.load('700 120px "General Sans"'),
      new Promise((resolve) => setTimeout(resolve, 1500))
    ])
  } catch {
    /* fallback face is fine */
  }

  buildTexture()
  start = performance.now()
  if (reduced) {
    reveal = 1
    gl.uniform1f(uReveal, 1)
    gl.uniform2f(uRes, canvasEl.value.width, canvasEl.value.height)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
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

  if (!reduced) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    holderEl?.addEventListener('pointerleave', onPointerLeave)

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
})

onBeforeUnmount(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  observer?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  holder.value?.removeEventListener('pointerleave', onPointerLeave)
  if (gl) {
    if (texture) gl.deleteTexture(texture)
    if (program) gl.deleteProgram(program)
    if (buffer) gl.deleteBuffer(buffer)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  gl = null
  program = null
  buffer = null
  texture = null
})
</script>

<template>
  <div ref="holder" class="particle-title" aria-hidden="true">
    <canvas ref="canvasEl" class="particle-title__canvas" />
    <span class="particle-title__fallback" :class="{ 'is-visible': failed }">{{ props.text }}</span>
  </div>
</template>
