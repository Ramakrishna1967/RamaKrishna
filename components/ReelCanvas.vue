<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    playing?: boolean
    duration?: number
    startAt?: number
    quality?: 'thumb' | 'full'
  }>(),
  { playing: true, duration: 24, startAt: 0, quality: 'full' }
)

const emit = defineEmits<{ (e: 'time', value: number): void }>()

const canvasEl = ref<HTMLCanvasElement | null>(null)
let gl: WebGLRenderingContext | null = null
let program: WebGLProgram | null = null
let buffer: WebGLBuffer | null = null
let uRes: WebGLUniformLocation | null = null
let uTime: WebGLUniformLocation | null = null
let uSeed: WebGLUniformLocation | null = null
let start = 0
let current = props.startAt
let lastEmit = 0
let visible = true
let observer: IntersectionObserver | null = null
let resizeObserver: ResizeObserver | null = null
let reduced = false

const vertexSource = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const fragmentSource = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uSeed;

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
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.3);
    a *= 0.5;
  }
  return v;
}

// soft luminous filament field
float sceneFlow(vec2 p, float t) {
  vec2 q = p * 2.1;
  q += vec2(fbm(q + t * 0.15), fbm(q + vec2(4.2, 1.7) - t * 0.12)) * 0.85;
  float band = sin(q.y * 5.5 + fbm(q * 1.7 + t * 0.2) * 5.0 - t * 0.9);
  float lines = smoothstep(0.55, 1.0, abs(band));
  float glow = smoothstep(0.4, 1.0, fbm(q * 0.8 - t * 0.1));
  return lines * 0.85 + glow * 0.28;
}

// topographic contours
float sceneContour(vec2 p, float t) {
  vec2 q = p * 1.6;
  float w = fbm(q * 1.4 + vec2(t * 0.05, -t * 0.03));
  float r = length(p) + (w - 0.5) * 0.42;
  float rings = abs(fract(r * 6.5 - t * 0.1) - 0.5);
  float line = smoothstep(0.08, 0.0, rings);
  float fade = smoothstep(1.15, 0.15, r);
  return line * fade * 0.9 + smoothstep(0.3, 0.0, r) * 0.16;
}

// perspective tunnel grid
float sceneTunnel(vec2 p, float t) {
  float r = length(p);
  float a = atan(p.y, p.x);
  float persp = 1.0 / (r + 0.16);
  float la = abs(fract(a * 3.183 + t * 0.06) - 0.5);
  float lr = abs(fract(persp * 0.55 - t * 0.55) - 0.5);
  float lines = smoothstep(0.045, 0.0, la) * smoothstep(0.08, 0.0, lr);
  lines += smoothstep(0.03, 0.0, la) * smoothstep(0.5, 0.0, lr) * 0.5;
  lines *= smoothstep(0.0, 0.12, r) * smoothstep(1.15, 0.25, r);
  return lines * 0.9 + smoothstep(0.09, 0.0, r) * 0.5;
}

// agent constellation
float sceneAgents(vec2 p, float t) {
  vec2 sp = p * 7.5;
  vec2 cell = floor(sp);
  vec2 lp = fract(sp) - 0.5;
  float dots = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      float h = hash(cell + o);
      vec2 off = (vec2(hash(cell + o + 1.7), hash(cell + o + 4.3)) - 0.5) * 0.7;
      float d = length(lp - o - off);
      float pul = 0.5 + 0.5 * sin(t * 2.0 + h * 30.0);
      dots += smoothstep(0.11 + pul * 0.05, 0.0, d) * step(0.55, h) * (0.6 + pul * 0.4);
    }
  }
  float lines = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 a = vec2(sin(t * 0.4 + fi * 2.1), cos(t * 0.31 + fi * 1.7)) * 0.55;
    vec2 b = vec2(sin(t * 0.27 + fi * 4.0), cos(t * 0.37 + fi * 3.0)) * 0.62;
    vec2 ab = b - a;
    vec2 ap = p - a;
    float hh = clamp(dot(ap, ab) / max(dot(ab, ab), 0.001), 0.0, 1.0);
    float d = length(ap - ab * hh);
    lines += smoothstep(0.004, 0.0, d) * 0.35;
  }
  return dots * 0.8 + lines;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= uRes.x / max(uRes.y, 1.0);

  float t = uTime;
  float scene = floor(t / 4.0);
  float local = mod(t, 4.0);
  float fade = smoothstep(0.0, 0.55, local) * smoothstep(4.0, 3.35, local);
  fade = 0.35 + 0.65 * fade;

  float s0 = sceneFlow(p, t + uSeed);
  float s1 = sceneContour(p, t);
  float s2 = sceneTunnel(p + vec2(0.0, 0.05), t);
  float s3 = sceneAgents(p, t);

  float s = s0;
  if (scene >= 1.0 && scene < 2.0) s = s1;
  else if (scene >= 2.0 && scene < 3.0) s = s2;
  else if (scene >= 3.0) s = s3;
  if (scene >= 4.0) s = s0;

  vec3 cold = vec3(0.56, 0.93, 0.86);
  vec3 hot = vec3(0.92, 0.99, 0.96);
  vec3 base = vec3(0.006, 0.026, 0.028);

  vec3 col = base;
  col += cold * s * 0.85 * fade;
  col += hot * pow(max(s - 0.55, 0.0), 2.2) * 0.6 * fade;

  float halo = exp(-length(p * vec2(0.82, 1.0)) * 2.1);
  col += cold * halo * 0.045;

  // scanline + grain, always on
  float scan = 0.96 + 0.04 * sin(uv.y * uRes.y * 0.85);
  float g = hash(gl_FragCoord.xy * 1.31 + fract(t) * 271.0);
  col *= scan;
  col += (g - 0.5) * 0.045;

  float vig = smoothstep(1.4, 0.25, length(p * vec2(0.9, 1.05)));
  col *= 0.3 + 0.7 * vig;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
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

function resize() {
  const el = canvasEl.value
  if (!el || !gl || !program) return
  const dpr = props.quality === 'thumb' ? 1 : Math.min(window.devicePixelRatio || 1, 1.2)
  const w = Math.max(1, Math.floor(el.clientWidth * dpr))
  const h = Math.max(1, Math.floor(el.clientHeight * dpr))
  if (el.width !== w || el.height !== h) {
    el.width = w
    el.height = h
    gl.viewport(0, 0, w, h)
    gl.uniform2f(uRes, w, h)
  }
}

function draw() {
  if (!gl || !program) return
  gl.uniform1f(uTime, current)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
}

useFrameLoop(
  (now) => {
    current = props.startAt + (now - start) / 1000
    if (props.duration > 0) current = current % props.duration
    if (now - lastEmit > 120) {
      emit('time', current)
      lastEmit = now
    }
    draw()
  },
  () => visible && props.playing && !reduced
)

function seek(value: number) {
  current = Math.max(0, Math.min(props.duration, value))
  start = performance.now() - current * 1000
  draw()
  emit('time', current)
}

defineExpose({ seek })

watch(
  () => props.playing,
  (playing) => {
    if (playing) start = performance.now() - current * 1000
  }
)

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = canvasEl.value
  if (!el) return

  gl = el.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  })
  if (!gl) return

  const vs = compile(gl.VERTEX_SHADER, vertexSource)
  const fs = compile(gl.FRAGMENT_SHADER, fragmentSource)
  if (!vs || !fs) return

  program = gl.createProgram()
  if (!program) return
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.useProgram(program)

  buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)

  uRes = gl.getUniformLocation(program, 'uRes')
  uTime = gl.getUniformLocation(program, 'uTime')
  uSeed = gl.getUniformLocation(program, 'uSeed')
  gl.uniform1f(uSeed, Math.random() * 10)

  resize()
  start = performance.now() - current * 1000
  draw()

  if (reduced) return

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        visible = !!entries[0]?.isIntersecting
      },
      { threshold: 0.01 }
    )
    observer.observe(el)
  }

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(() => {
      resize()
      if (!props.playing) draw()
    })
    resizeObserver.observe(el)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  resizeObserver?.disconnect()
  if (gl) {
    if (program) gl.deleteProgram(program)
    if (buffer) gl.deleteBuffer(buffer)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  gl = null
})
</script>

<template>
  <canvas ref="canvasEl" class="reel-canvas" />
</template>
