<script setup lang="ts">
import * as THREE from 'three'

const props = withDefaults(defineProps<{ text?: string }>(), { text: 'RAMA KRISHNA' })

const holder = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const failed = ref(false)
const loaded = useState('loaded', () => false)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.OrthographicCamera | null = null
let geometry: THREE.BufferGeometry | null = null
let material: THREE.ShaderMaterial | null = null
let points: THREE.Points | null = null

let raf = 0
let start = 0
let W = 1
let H = 1
let reveal = 0
let dissolve = 0
let lastScroll = 0
let scrollBoost = 0
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let lenisOff: (() => void) | null = null
let reduced = false
const pRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.75) : 1

const TRAIL = 10
const trailVecs = Array.from({ length: TRAIL }, () => new THREE.Vector3(0, 0, 0))
const trail = Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, life: 0 }))
let trailHead = 0

const vertexShader = `
uniform float uReveal;
uniform float uTime;
uniform float uDissolve;
uniform float uSize;
uniform vec3 uTrail[${TRAIL}];

attribute vec3 aRand;
attribute vec3 aDir;
attribute float aSeed;
attribute float aScale;

varying float vAlpha;

void main() {
  vec3 pos = position;

  float delay = aSeed * 0.42;
  float prog = clamp((uReveal - delay) / 0.58, 0.0, 1.0);
  prog = 1.0 - pow(1.0 - prog, 3.0);

  vec3 scatter = pos + aDir * (26.0 + aRand.x * 300.0);
  pos = mix(scatter, pos, prog);

  float t = uTime * (0.4 + aRand.y * 0.7);
  pos.x += sin(t + aSeed * 6.2831) * (0.5 + aRand.z * 2.4) * (0.35 + prog * 0.65);
  pos.y += cos(t * 1.17 + aSeed * 8.0) * (0.4 + aRand.x * 2.0) * (0.35 + prog * 0.65);
  pos.z += sin(t * 0.7 + aSeed * 3.0) * 1.4;

  for (int i = 0; i < ${TRAIL}; i++) {
    float life = uTrail[i].z;
    if (life > 0.001) {
      vec2 d = pos.xy - uTrail[i].xy;
      float dist = length(d);
      float force = smoothstep(92.0, 0.0, dist) * life;
      pos.xy += normalize(d + vec2(0.0001)) * force * 38.0;
      pos.z += force * 16.0;
    }
  }

  pos += aDir * uDissolve * (70.0 + aRand.z * 240.0);

  vAlpha = (0.52 + aRand.y * 0.48) * prog * (1.0 - uDissolve * 0.82);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale * (0.55 + prog * 0.65);
}
`

const fragmentShader = `
varying float vAlpha;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.12, d) * vAlpha;
  gl_FragColor = vec4(vec3(0.94, 0.975, 0.955), a);
}
`

function fitText(ctx: CanvasRenderingContext2D, lines: string[], maxWidth: number, maxSize: number) {
  const probe = 100
  const font = (size: number) => `600 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`
  ctx.font = font(probe)
  let widest = 1
  for (const line of lines) widest = Math.max(widest, ctx.measureText(line).width)
  return Math.min((maxWidth / widest) * probe, maxSize)
}

function buildParticles() {
  if (!scene || !renderer) return
  W = Math.max(1, holder.value?.clientWidth || window.innerWidth)
  H = Math.max(1, holder.value?.clientHeight || window.innerHeight * 0.5)

  if (geometry) {
    geometry.dispose()
    scene.remove(points as THREE.Points)
    points = null
  }

  const off = document.createElement('canvas')
  off.width = Math.floor(W)
  off.height = Math.floor(H)
  const ctx = off.getContext('2d', { willReadFrequently: true })
  if (!ctx) return

  const mobile = W < 760
  const lines = mobile ? ['RAMA', 'KRISHNA'] : ['RAMA KRISHNA']
  const maxWidth = W * (mobile ? 0.86 : 0.9)
  const maxSize = H * (mobile ? 0.46 : 0.52)
  const size = Math.floor(fitText(ctx, lines, maxWidth, maxSize))
  const font = `600 ${size}px "General Sans", "Helvetica Neue", Arial, sans-serif`

  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = font
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = `${Math.round(-size * 0.035)}px`

  const lineHeight = size * 0.84
  const total = (lines.length - 1) * lineHeight
  lines.forEach((line, i) => {
    const y = H / 2 - total / 2 + i * lineHeight
    ctx.fillText(line, W / 2, y)
  })

  const data = ctx.getImageData(0, 0, off.width, off.height).data
  const step = mobile ? 2 : 2
  const coords: number[] = []
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const a = data[(y * off.width + x) * 4 + 3]
      if (a > 110) coords.push(x, y)
    }
  }

  const count = Math.floor(coords.length / 2)
  if (!count) return

  const positions = new Float32Array(count * 3)
  const rand = new Float32Array(count * 3)
  const dir = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  const scale = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const x = coords[i * 2]!
    const y = coords[i * 2 + 1]!
    const i3 = i * 3
    positions[i3] = x - W / 2 + (Math.random() - 0.5) * 2.0
    positions[i3 + 1] = H / 2 - y + (Math.random() - 0.5) * 2.0
    positions[i3 + 2] = (Math.random() - 0.5) * 4

    rand[i3] = Math.random()
    rand[i3 + 1] = Math.random()
    rand[i3 + 2] = Math.random()

    const ang = Math.random() * Math.PI * 2
    const up = Math.random() * 0.6 + 0.2
    dir[i3] = Math.cos(ang) * up
    dir[i3 + 1] = Math.sin(ang) * up + (Math.random() - 0.5) * 0.6
    dir[i3 + 2] = (Math.random() - 0.5) * 0.4

    seed[i] = Math.random()
    scale[i] = 0.55 + Math.random() * 0.9
  }

  geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 3))
  geometry.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scale, 1))

  if (!material) {
    material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uReveal: { value: reduced ? 1 : 0 },
        uTime: { value: 0 },
        uDissolve: { value: 0 },
        uSize: { value: Math.min(2.6, 1.9 * pRatio) * (mobile ? 0.9 : 1) },
        uTrail: { value: trailVecs }
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.NormalBlending
    })
  }

  points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  renderer.setPixelRatio(pRatio)
  resizeRenderer()
}

function resizeRenderer() {
  if (!renderer || !camera) return
  W = Math.max(1, holder.value?.clientWidth || window.innerWidth)
  H = Math.max(1, holder.value?.clientHeight || window.innerHeight * 0.5)
  renderer.setSize(W, H, false)
  camera.left = -W / 2
  camera.right = W / 2
  camera.top = H / 2
  camera.bottom = -H / 2
  camera.updateProjectionMatrix()
}

function draw(time: number) {
  if (!renderer || !scene || !camera || !material) return
  const t = (time - start) / 1000

  if (loaded.value && !reduced) {
    reveal += (1 - reveal) * 0.022
  }
  if (reduced) reveal = 1

  dissolve += (scrollBoost - dissolve) * 0.16
  scrollBoost *= 0.86

  for (const p of trail) p.life *= 0.9
  for (let i = 0; i < TRAIL; i++) {
    trailVecs[i]!.set(trail[i]!.x, trail[i]!.y, trail[i]!.life)
  }

  material.uniforms.uReveal!.value = reveal
  material.uniforms.uDissolve!.value = Math.min(dissolve, 1)
  material.uniforms.uTime!.value = t
  renderer.render(scene, camera)
}

function loop(time: number) {
  if (document.hidden) {
    raf = requestAnimationFrame(loop)
    return
  }
  draw(time)
  raf = requestAnimationFrame(loop)
}

function pushTrail(clientX: number, clientY: number) {
  const el = holder.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const lx = clientX - rect.left
  const ly = clientY - rect.top
  if (lx < -40 || ly < -40 || lx > rect.width + 40 || ly > rect.height + 40) return
  const wx = lx - rect.width / 2
  const wy = rect.height / 2 - ly
  const prev = trail[trailHead]
  if (prev) {
    const mx = prev.x + (wx - prev.x) * 0.5
    const my = prev.y + (wy - prev.y) * 0.5
    trailHead = (trailHead + 1) % TRAIL
    trail[trailHead] = { x: mx, y: my, life: 1 }
  }
  trailHead = (trailHead + 1) % TRAIL
  trail[trailHead] = { x: wx, y: wy, life: 1 }
}

function onPointerMove(e: PointerEvent) {
  pushTrail(e.clientX, e.clientY)
}

function onScroll() {
  const y = window.scrollY || 0
  const delta = Math.abs(y - lastScroll)
  lastScroll = y
  scrollBoost = Math.max(scrollBoost, Math.min(delta / 90, 1))
}

function scheduleRebuild() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    buildParticles()
  }, 220)
}

function onResize() {
  resizeRenderer()
  scheduleRebuild()
}

onMounted(async () => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = canvasEl.value
  if (!el) return

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: el,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    })
    renderer.setClearColor(0x000000, 0)
  } catch {
    failed.value = true
    return
  }

  scene = new THREE.Scene()
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  camera.position.z = 10

  try {
    await Promise.race([
      document.fonts?.load('600 120px "General Sans"'),
      new Promise((resolve) => setTimeout(resolve, 1600))
    ])
  } catch {
    /* font fallback is fine */
  }

  buildParticles()
  start = performance.now()
  draw(start)

  if (!reduced) {
    raf = requestAnimationFrame(loop)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    const nuxtApp = useNuxtApp() as any
    const lenis = nuxtApp.$lenis
    if (lenis?.on) {
      const handler = ({ velocity }: { velocity: number }) => {
        scrollBoost = Math.max(scrollBoost, Math.min(Math.abs(velocity) / 45, 1))
      }
      lenis.on('scroll', handler)
      lenisOff = () => lenis.off?.('scroll', handler)
    }
  } else {
    reveal = 1
    draw(start)
  }
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  if (resizeTimer) clearTimeout(resizeTimer)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  lenisOff?.()
  geometry?.dispose()
  material?.dispose()
  renderer?.dispose()
  if (renderer) renderer.forceContextLoss?.()
  geometry = null
  material = null
  renderer = null
  scene = null
  points = null
  camera = null
})
</script>

<template>
  <div ref="holder" class="particle-title" aria-hidden="true">
    <canvas ref="canvasEl" class="particle-title__canvas" />
    <span class="particle-title__fallback" :class="{ 'is-visible': failed }">{{ props.text }}</span>
  </div>
</template>
