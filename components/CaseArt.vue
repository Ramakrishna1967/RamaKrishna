<script setup lang="ts">
import type { CaseStudy } from '~/data/content'

const props = defineProps<{ variant: CaseStudy['art'] }>()

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const seedMap: Record<CaseStudy['art'], number> = {
  trace: 91,
  parallel: 207,
  blocks: 331,
  graph: 487,
  flow: 617,
  shadow: 743
}

const art = computed(() => {
  const r = rng(seedMap[props.variant])

  // observability trace
  const spans = Array.from({ length: 7 }, (_, i) => ({
    y: 148 + i * 76,
    w: 220 + r() * 470,
    x: 120 + r() * 170,
    label: ['trace.run', 'agent.step', 'tool.call', 'retrieval', 'guardrail', 'planner', 'memory'][i]
  }))
  let trace = 'M -40 560'
  for (let x = 0; x <= 1720; x += 40) {
    const y = 540 + Math.sin(x * 0.011) * 26 + (r() - 0.5) * 52
    trace += ` L ${x} ${Math.round(y)}`
  }

  // parallel worktrees
  const columns = Array.from({ length: 9 }, (_, i) => ({
    x: 70 + i * 178,
    lines: Array.from({ length: 9 }, () => 26 + r() * 86)
  }))

  // isometric blocks
  const blocks = Array.from({ length: 26 }, (_, i) => {
    const col = i % 7
    const row = Math.floor(i / 7)
    return {
      x: 280 + col * 176 - row * 30,
      y: 210 + row * 104 + col * 26,
      s: 60 + r() * 46,
      lit: r() > 0.68
    }
  })

  // knowledge graph
  const nodes = Array.from({ length: 54 }, () => ({ x: 120 + r() * 1360, y: 100 + r() * 700, s: 2 + r() * 5 }))
  const edges: { x1: number; y1: number; x2: number; y2: number }[] = []
  nodes.forEach((n, i) => {
    const sorted = nodes
      .map((m, j) => ({ j, d: Math.hypot(m.x - n.x, m.y - n.y) }))
      .filter((m) => m.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)
    sorted.forEach((m) => {
      if (m.d < 280) edges.push({ x1: n.x, y1: n.y, x2: nodes[m.j]!.x, y2: nodes[m.j]!.y })
    })
  })
  const hubs = [
    { x: 460, y: 300, label: 'file / router.py', s: 9 },
    { x: 860, y: 490, label: 'class / GraphEngine', s: 12 },
    { x: 1220, y: 250, label: 'call / query', s: 8 },
    { x: 690, y: 710, label: 'test / retrieval', s: 7 }
  ]

  // crowd flow field
  const curves = Array.from({ length: 22 }, (_, i) => {
    const y0 = 40 + i * 42
    let d = `M -40 ${y0}`
    for (let x = 0; x <= 1700; x += 110) {
      const y = y0 + Math.sin(x * 0.0042 + i * 0.55) * 54 + Math.cos(x * 0.008 + i) * 16
      d += ` L ${x} ${Math.round(y)}`
    }
    return { d, hot: i % 5 === 0 }
  })
  const crowd = Array.from({ length: 140 }, () => ({ x: r() * 1600, y: r() * 900, s: 1 + r() * 2.4 }))

  return { spans, trace, columns, blocks, nodes, edges, hubs, curves, crowd }
})
</script>

<template>
  <div class="case-art" :class="`case-art--${variant}`" aria-hidden="true">
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <radialGradient :id="`${variant}-glow`" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#c8fff4" stop-opacity="0.78" />
          <stop offset="42%" stop-color="#3aa79d" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#03181a" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="`${variant}-sheen`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#103c3f" />
          <stop offset="48%" stop-color="#081b1c" />
          <stop offset="100%" stop-color="#02090a" />
        </linearGradient>
        <linearGradient :id="`${variant}-fade`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#02090a" stop-opacity="0.78" />
          <stop offset="30%" stop-color="#02090a" stop-opacity="0.02" />
          <stop offset="70%" stop-color="#02090a" stop-opacity="0.04" />
          <stop offset="100%" stop-color="#02090a" stop-opacity="0.9" />
        </linearGradient>
        <pattern :id="`${variant}-grid`" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M80 0H0V80" fill="none" stroke="#8fd9cf" stroke-opacity="0.07" stroke-width="1" />
        </pattern>
        <filter :id="`${variant}-blur`" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      <rect width="1600" height="900" :fill="`url(#${variant}-sheen)`" />
      <rect width="1600" height="900" :fill="`url(#${variant}-grid)`" />

      <!-- OBSERVABILITY TRACE -->
      <g v-if="variant === 'trace'" class="art-trace">
        <ellipse cx="880" cy="450" rx="720" ry="420" :fill="`url(#trace-glow)`" opacity="0.7" />
        <g v-for="n in 20" :key="`h${n}`">
          <line x1="0" :y1="n * 46" x2="1600" :y2="n * 46" stroke="#9fe6d9" stroke-opacity="0.055" />
        </g>
        <g>
          <rect
            v-for="(s, i) in art.spans"
            :key="i"
            :x="s.x"
            :y="s.y"
            :width="s.w"
            height="24"
            rx="4"
            fill="#8fe0d2"
            fill-opacity="0.05"
            stroke="#9fe6d9"
            stroke-opacity="0.3"
          />
          <text
            v-for="(s, i) in art.spans"
            :key="`t${i}`"
            :x="s.x + 12"
            :y="s.y + 16"
            fill="#c9f3eb"
            fill-opacity="0.72"
            font-family="ui-monospace, monospace"
            font-size="11"
            letter-spacing="1"
          >
            {{ s.label }} · {{ 12 + i * 7 }}ms
          </text>
          <line
            v-for="(s, i) in art.spans"
            :key="`l${i}`"
            :x1="s.x + s.w"
            :y1="s.y + 12"
            x2="1512"
            :y2="s.y + 12"
            stroke="#9fe6d9"
            stroke-opacity="0.12"
            stroke-dasharray="2 6"
          />
        </g>
        <path :d="art.trace" fill="none" stroke="#7fe3d3" stroke-opacity="0.34" stroke-width="10" :filter="`url(#trace-blur)`" />
        <path :d="art.trace" fill="none" stroke="#eafffb" stroke-opacity="0.95" stroke-width="1.8" />
        <g v-for="n in 8" :key="`n${n}`">
          <circle :cx="120 + n * 188" :cy="540 + Math.sin(n * 2.1) * 40" r="5" fill="#d8fff7" />
          <circle :cx="120 + n * 188" :cy="540 + Math.sin(n * 2.1) * 40" r="16" fill="none" stroke="#7fe3d3" stroke-opacity="0.35" />
        </g>
        <text x="120" y="806" fill="#9fe6d9" fill-opacity="0.6" font-family="ui-monospace, monospace" font-size="12" letter-spacing="2">
          OXLY / TRACE EXPLORER — LIVE RUN 04
        </text>
      </g>

      <!-- PARALLEL WORKTREES -->
      <g v-else-if="variant === 'parallel'" class="art-parallel">
        <ellipse cx="820" cy="500" rx="700" ry="380" :fill="`url(#parallel-glow)`" opacity="0.52" />
        <g v-for="(col, i) in art.columns" :key="i">
          <rect :x="col.x" y="120" width="140" height="610" rx="6" fill="#04181a" fill-opacity="0.7" stroke="#8fded2" stroke-opacity="0.2" />
          <rect :x="col.x" y="120" width="140" height="34" rx="6" fill="#8fded2" fill-opacity="0.08" />
          <circle :cx="col.x + 16" cy="137" r="3.5" fill="#8fded2" fill-opacity="0.65" />
          <text :x="col.x + 28" y="141" fill="#bdf1e8" fill-opacity="0.7" font-family="ui-monospace, monospace" font-size="10" letter-spacing="1">
            wt/0{{ i + 1 }}
          </text>
          <rect
            v-for="(w, j) in col.lines"
            :key="j"
            :x="col.x + 16"
            :y="186 + j * 30"
            :width="w"
            height="3"
            rx="1.5"
            fill="#9fe6d9"
            :fill-opacity="0.16 + (j % 3) * 0.09"
          />
        </g>
        <g stroke="#9fe6d9" stroke-opacity="0.35" stroke-width="1.2" fill="none">
          <path d="M 140 300 C 420 220 620 360 820 420 S 1220 380 1460 300" />
          <path d="M 140 470 C 440 540 640 470 820 520 S 1240 600 1460 500" />
        </g>
        <g>
          <rect x="766" y="392" width="108" height="108" rx="4" fill="#071b1d" stroke="#bdf1e8" stroke-opacity="0.6" transform="rotate(45 820 446)" />
          <text x="820" y="442" text-anchor="middle" fill="#eafffb" font-family="ui-monospace, monospace" font-size="11" letter-spacing="1.5">MERGE</text>
          <text x="820" y="460" text-anchor="middle" fill="#8fded2" font-family="ui-monospace, monospace" font-size="9" letter-spacing="1">CONTRACT OK</text>
        </g>
        <text x="120" y="806" fill="#9fe6d9" fill-opacity="0.6" font-family="ui-monospace, monospace" font-size="12" letter-spacing="2">
          SWARM / 08 WORKTREES — 02 CONFLICTS CAUGHT
        </text>
      </g>

      <!-- CONSTRUCT BLOCKS -->
      <g v-else-if="variant === 'blocks'" class="art-blocks">
        <ellipse cx="820" cy="500" rx="700" ry="400" :fill="`url(#blocks-glow)`" opacity="0.58" />
        <g v-for="(b, i) in art.blocks" :key="i">
          <g :transform="`translate(${b.x} ${b.y})`">
            <path :d="`M0 0 L${b.s} ${b.s * 0.5} L0 ${b.s} L${-b.s} ${b.s * 0.5} Z`" fill="#8fded2" :fill-opacity="b.lit ? 0.16 : 0.05" stroke="#9fe6d9" stroke-opacity="0.34" />
            <path :d="`M${-b.s} ${b.s * 0.5} L0 ${b.s} L0 ${b.s * 1.9} L${-b.s} ${b.s * 1.4} Z`" fill="#031012" fill-opacity="0.7" stroke="#9fe6d9" stroke-opacity="0.16" />
            <path :d="`M${b.s} ${b.s * 0.5} L0 ${b.s} L0 ${b.s * 1.9} L${b.s} ${b.s * 1.4} Z`" fill="#062023" fill-opacity="0.8" stroke="#9fe6d9" stroke-opacity="0.22" />
          </g>
        </g>
        <g font-family="ui-monospace, monospace" fill="#c9f3eb" fill-opacity="0.75" font-size="11" letter-spacing="1">
          <rect x="1122" y="170" width="300" height="170" rx="5" fill="#041416" fill-opacity="0.82" stroke="#9fe6d9" stroke-opacity="0.25" />
          <text x="1142" y="198">supervisor.plan()</text>
          <text x="1142" y="224" fill-opacity="0.45">→ delegate 04 agents</text>
          <text x="1142" y="250" fill-opacity="0.45">→ sandbox: docker</text>
          <text x="1142" y="276" fill-opacity="0.45">→ stream: ws / tokens</text>
          <text x="1142" y="312" fill="#8fded2">status: building</text>
        </g>
        <text x="120" y="806" fill="#9fe6d9" fill-opacity="0.6" font-family="ui-monospace, monospace" font-size="12" letter-spacing="2">
          CONSTRUCT / FOUR AGENTS — ONE SUPERVISOR
        </text>
      </g>

      <!-- KNOWLEDGE GRAPH -->
      <g v-else-if="variant === 'graph'" class="art-graph">
        <ellipse cx="800" cy="460" rx="760" ry="430" :fill="`url(#graph-glow)`" opacity="0.52" />
        <g stroke="#7fe3d3" stroke-opacity="0.22" stroke-width="1">
          <line v-for="(e, i) in art.edges" :key="i" :x1="e.x1" :y1="e.y1" :x2="e.x2" :y2="e.y2" />
        </g>
        <g>
          <circle v-for="(n, i) in art.nodes" :key="i" :cx="n.x" :cy="n.y" :r="n.s" fill="#d8fff7" fill-opacity="0.72" />
          <circle v-for="(n, i) in art.nodes" :key="`g${i}`" :cx="n.x" :cy="n.y" :r="n.s + 4" fill="none" stroke="#8fded2" stroke-opacity="0.16" />
        </g>
        <g v-for="(h, i) in art.hubs" :key="`hub${i}`">
          <circle :cx="h.x" :cy="h.y" :r="h.s + 12" fill="#8fded2" fill-opacity="0.08" />
          <circle :cx="h.x" :cy="h.y" :r="h.s" fill="#eafffb" />
          <line :x1="h.x + 12" :y1="h.y - 12" :x2="h.x + 130" :y2="h.y - 60" stroke="#9fe6d9" stroke-opacity="0.4" />
          <text :x="h.x + 136" :y="h.y - 62" fill="#d8fff7" fill-opacity="0.8" font-family="ui-monospace, monospace" font-size="11" letter-spacing="1">
            {{ h.label }}
          </text>
        </g>
        <g font-family="ui-monospace, monospace" font-size="11" letter-spacing="1">
          <rect x="102" y="120" width="330" height="118" rx="5" fill="#041416" fill-opacity="0.85" stroke="#9fe6d9" stroke-opacity="0.24" />
          <text x="122" y="148" fill="#c9f3eb">MATCH (f:File)-[:IMPORTS]→</text>
          <text x="122" y="174" fill="#c9f3eb">(m:Module) WHERE f.name =</text>
          <text x="122" y="200" fill="#8fded2">'router.py' RETURN m</text>
          <text x="122" y="224" fill="#9fe6d9" fill-opacity="0.55">142 nodes · 318 relations</text>
        </g>
        <text x="120" y="806" fill="#9fe6d9" fill-opacity="0.6" font-family="ui-monospace, monospace" font-size="12" letter-spacing="2">
          CODEVIZ / REPOSITORY AS A LIVING GRAPH
        </text>
      </g>

      <!-- CROWD FLOW -->
      <g v-else-if="variant === 'flow'" class="art-flow">
        <ellipse cx="1090" cy="520" rx="620" ry="380" :fill="`url(#flow-glow)`" opacity="0.72" />
        <g fill="none" stroke="#8fded2" :stroke-opacity="'0.2'" stroke-width="1">
          <path v-for="(c, i) in art.curves" :key="i" :d="c.d" :stroke-opacity="c.hot ? 0.5 : 0.14" :stroke-width="c.hot ? 1.7 : 1" />
        </g>
        <g>
          <circle v-for="(d, i) in art.crowd" :key="i" :cx="d.x" :cy="d.y" :r="d.s" fill="#d8fff7" :fill-opacity="i % 4 === 0 ? 0.55 : 0.22" />
        </g>
        <g>
          <circle cx="1110" cy="500" r="150" fill="#ff8d6b" fill-opacity="0.05" />
          <circle cx="1110" cy="500" r="80" fill="#ff8d6b" fill-opacity="0.08" />
          <circle cx="1110" cy="500" r="7" fill="#ffb59f" />
          <text x="1110" y="478" text-anchor="middle" fill="#ffcfc2" font-family="ui-monospace, monospace" font-size="11" letter-spacing="1.5">BOTTLENECK</text>
        </g>
        <path d="M 180 690 C 420 620 560 660 760 560 S 1040 380 1310 300" fill="none" stroke="#d8fff7" stroke-opacity="0.7" stroke-width="1.4" stroke-dasharray="5 7" />
        <g font-family="ui-monospace, monospace" font-size="11" letter-spacing="1">
          <rect x="1040" y="660" width="382" height="112" rx="5" fill="#041416" fill-opacity="0.84" stroke="#9fe6d9" stroke-opacity="0.24" />
          <text x="1060" y="688" fill="#ffcfc2">SECTOR 02 DENSITY 84%</text>
          <text x="1060" y="714" fill="#c9f3eb" fill-opacity="0.7">reroute via east gate +4.2s</text>
          <text x="1060" y="740" fill="#9fe6d9" fill-opacity="0.55">agents 4,182 · forecast 90s</text>
        </g>
        <text x="120" y="806" fill="#9fe6d9" fill-opacity="0.6" font-family="ui-monospace, monospace" font-size="12" letter-spacing="2">
          CROWD FLOW / SENSE — SIMULATE — REROUTE
        </text>
      </g>

      <!-- SHADOW -->
      <g v-else class="art-shadow">
        <radialGradient id="shadow-eclipse" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#021012" stop-opacity="1" />
          <stop offset="60%" stop-color="#03181a" stop-opacity="0.95" />
          <stop offset="78%" stop-color="#7fe3d3" stop-opacity="0.22" />
          <stop offset="88%" stop-color="#03181a" stop-opacity="0.4" />
          <stop offset="100%" stop-color="#02090a" stop-opacity="0" />
        </radialGradient>
        <circle cx="800" cy="460" r="560" fill="url(#shadow-eclipse)" />
        <g fill="none" stroke="#9fe6d9" stroke-opacity="0.18">
          <circle cx="800" cy="460" r="290" />
          <circle cx="800" cy="460" r="360" stroke-opacity="0.1" />
          <circle cx="800" cy="460" r="430" stroke-opacity="0.06" />
        </g>
        <g>
          <path d="M 770 290 C 750 380 752 540 770 630 C 790 660 810 660 830 630 C 848 540 850 380 830 290 Z" fill="#9fe6d9" fill-opacity="0.16" />
          <path d="M 770 290 C 750 380 752 540 770 630" fill="none" stroke="#d8fff7" stroke-opacity="0.42" stroke-width="1.4" />
          <path d="M 830 290 C 850 380 848 540 830 630" fill="none" stroke="#d8fff7" stroke-opacity="0.42" stroke-width="1.4" />
          <ellipse cx="800" cy="460" rx="180" ry="300" fill="#7fe3d3" fill-opacity="0.09" filter="url(#shadow-blur)" />
        </g>
        <g font-family="ui-monospace, monospace" font-size="11" letter-spacing="1">
          <rect x="110" y="650" width="360" height="140" rx="6" fill="#041416" fill-opacity="0.8" stroke="#9fe6d9" stroke-opacity="0.25" />
          <text x="132" y="680" fill="#c9f3eb">shadow.exe — plan</text>
          <text x="132" y="708" fill="#9fe6d9" fill-opacity="0.6">01 open reports.xlsx</text>
          <text x="132" y="732" fill="#9fe6d9" fill-opacity="0.6">02 summarise → email</text>
          <text x="132" y="756" fill="#ffcfc2">ctrl + alt + esc  /  stop</text>
        </g>
        <text x="120" y="120" fill="#9fe6d9" fill-opacity="0.6" font-family="ui-monospace, monospace" font-size="12" letter-spacing="2">
          SHADOW / AGENTS FOR YOUR PC
        </text>
      </g>

      <rect width="1600" height="900" :fill="`url(#${variant}-fade)`" />
    </svg>
    <div class="case-art__vignette" />
  </div>
</template>
