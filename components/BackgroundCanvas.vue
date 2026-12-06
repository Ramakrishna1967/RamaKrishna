<script setup lang="ts">
const canvasEl = ref<HTMLCanvasElement | null>(null)
let raf = 0
let gl: WebGLRenderingContext | null = null
let program: WebGLProgram | null = null
let buffer: WebGLBuffer | null = null
let uRes: WebGLUniformLocation | null = null
let uTime: WebGLUniformLocation | null = null
let uPointer: WebGLUniformLocation | null = null
let start = 0
let width = 1
let height = 1
let failed = false
const reduced = process.client ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
const pointer = { x: 0.5, y: 0.55 }
let targetX = 0.5
let targetY = 0.55
let visible = true

const vertexSource = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const fragmentSource = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;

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
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(31.7, 11.3);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv;
  p.x *= uRes.x / max(uRes.y, 1.0);

  float t = uTime * 0.024;
  vec2 warpUv = p * 1.15 + vec2(0.0, -0.35);
  vec2 warp = vec2(
    fbm(warpUv * 1.25 + vec2(t * 1.4, -t * 0.7)),
    fbm(warpUv * 1.25 + vec2(4.2 - t, 1.7 + t * 0.9))
  );
  float f = fbm(warpUv + warp * 1.6);
  float f2 = fbm(warpUv * 2.6 + warp * 2.2 + vec2(t * 2.0, 0.0));

  // light shafts falling from the top of the frame
  float shaft = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float origin = 0.36 + fi * 0.17 + sin(t * 1.1 + fi * 2.0) * 0.035;
    float spread = 0.13 + fi * 0.07;
    float x = (uv.x - origin) + (1.0 - uv.y) * (fi - 1.0) * 0.30;
    shaft += exp(-x * x / (spread * spread)) * (0.34 - fi * 0.07);
  }
  shaft *= smoothstep(0.0, 0.22, uv.y);
  shaft *= 0.55 + 0.45 * f2;

  // broad horizon glow, pointer-reactive
  float px = (uv.x - uPointer.x) * 1.5;
  float py = (uv.y - uPointer.y) * 1.1;
  float beacon = exp(-(px * px + py * py) * 3.2);
  float topGlow = exp(-pow((uv.x - 0.52) * 1.5, 2.0)) * smoothstep(0.18, 1.0, uv.y);

  vec3 base = vec3(0.006, 0.016, 0.019);
  vec3 deep = vec3(0.012, 0.065, 0.072);
  vec3 teal = vec3(0.08, 0.36, 0.37);
  vec3 pale = vec3(0.62, 0.86, 0.82);

  vec3 col = base;
  col = mix(col, deep, smoothstep(0.25, 0.95, f) * 0.95);
  col += teal * smoothstep(0.38, 0.95, f) * (0.30 + 0.45 * shaft);
  col += teal * smoothstep(0.45, 0.9, f2) * 0.18;
  col += pale * shaft * 0.20 * (0.4 + f2);
  col += pale * beacon * 0.10;
  col += teal * topGlow * 0.22;

  // vignette + lower darkness keeps content legible
  float vig = smoothstep(1.25, 0.25, length((uv - vec2(0.5, 0.54)) * vec2(1.25, 1.0)));
  col *= 0.35 + 0.65 * vig;
  col *= 0.55 + 0.45 * smoothstep(0.0, 0.45, uv.y);

  // film grain baked into the field
  float g = hash(gl_FragCoord.xy * 0.73 + fract(uTime * 0.4) * 271.0);
  col += (g - 0.5) * 0.035;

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
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  width = Math.max(1, window.innerWidth)
  height = Math.max(1, window.innerHeight)
  const w = Math.floor(width * dpr)
  const h = Math.floor(height * dpr)
  if (el.width !== w || el.height !== h) {
    el.width = w
    el.height = h
    gl.viewport(0, 0, w, h)
    gl.uniform2f(uRes, w, h)
  }
}

function draw(time: number) {
  if (!gl || !program) return
  pointer.x += (targetX - pointer.x) * 0.045
  pointer.y += (targetY - pointer.y) * 0.045
  gl.uniform1f(uTime, (time - start) / 1000)
  gl.uniform2f(uPointer, pointer.x, pointer.y)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
}

function loop(time: number) {
  if (!visible || !gl) return
  draw(time)
  raf = requestAnimationFrame(loop)
}

function onPointer(e: PointerEvent) {
  targetX = e.clientX / Math.max(window.innerWidth, 1)
  targetY = 1 - e.clientY / Math.max(window.innerHeight, 1)
}

function onVisibility() {
  visible = !document.hidden
  if (visible && gl && !reduced) {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(loop)
  }
}

onMounted(() => {
  const el = canvasEl.value
  if (!el) return

  gl = el.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  })

  if (!gl) {
    failed = true
    document.documentElement.classList.add('no-webgl')
    return
  }

  const vs = compile(gl.VERTEX_SHADER, vertexSource)
  const fs = compile(gl.FRAGMENT_SHADER, fragmentSource)
  if (!vs || !fs) {
    failed = true
    document.documentElement.classList.add('no-webgl')
    return
  }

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
  uPointer = gl.getUniformLocation(program, 'uPointer')

  resize()
  start = performance.now()
  draw(start)

  if (reduced) return

  raf = requestAnimationFrame(loop)
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  if (document.fonts?.ready) document.fonts.ready.then(resize)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointer)
  document.removeEventListener('visibilitychange', onVisibility)
  if (gl) {
    if (program) gl.deleteProgram(program)
    if (buffer) gl.deleteBuffer(buffer)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  gl = null
})
</script>

<template>
  <div class="bg-canvas" aria-hidden="true">
    <canvas ref="canvasEl" />
    <div class="bg-canvas__fallback" />
  </div>
</template>
