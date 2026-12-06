<script setup lang="ts">
interface Day {
  date: string
  count: number
  level: number
}

const props = defineProps<{ days: Day[]; year: string; total: number }>()

interface Cell {
  day: Day | null
  index: number
  col: number
  row: number
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const WEEKDAYS = ['', 'MON', '', 'WED', '', 'FRI', '']

const rootEl = ref<HTMLElement | null>(null)
const gridEl = ref<HTMLElement | null>(null)
const focusIdx = ref(0)
const inView = ref(false)
const tip = ref<{ day: Day; x: number; y: number } | null>(null)

let observer: IntersectionObserver | null = null

const layout = computed(() => {
  const days = props.days
  if (!days.length) {
    return { cells: [] as Cell[], weeks: 0, months: [] as string[], first: 0, last: 0 }
  }

  const offset = new Date(`${days[0]!.date}T00:00:00Z`).getUTCDay()
  const cells: Cell[] = []

  for (let i = 0; i < offset; i++) {
    cells.push({ day: null, index: i, col: 0, row: i })
  }

  days.forEach((day, i) => {
    const index = offset + i
    cells.push({ day, index, col: Math.floor(index / 7), row: index % 7 })
  })

  const used = cells.length
  const weeks = Math.ceil(used / 7)

  for (let index = used; index < weeks * 7; index++) {
    cells.push({ day: null, index, col: Math.floor(index / 7), row: index % 7 })
  }

  const monthByCol = new Map<number, number>()
  days.forEach((day, i) => {
    const col = Math.floor((offset + i) / 7)
    if (!monthByCol.has(col)) {
      monthByCol.set(col, new Date(`${day.date}T00:00:00Z`).getUTCMonth())
    }
  })

  const months: string[] = Array.from({ length: weeks }, () => '')
  let previous = -1
  for (const [col, month] of monthByCol) {
    if (month !== previous) {
      months[col] = MONTHS[month] ?? ''
      previous = month
    }
  }

  return { cells, weeks, months, first: offset, last: offset + days.length - 1 }
})

// Keep the first real day as the single tab stop, including in server HTML.
focusIdx.value = layout.value.first

const dateLong = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

const dateShort = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC'
})

const spanLabel = computed(() => (props.year === 'last' ? 'the last 12 months' : props.year))

const summary = computed(() => {
  const span = layout.value
  if (!span.cells.length) return `No contribution data for ${spanLabel.value}.`
  return `Contribution activity for ${spanLabel.value}: ${props.total.toLocaleString('en-US')} contributions. Use the arrow keys to move between days.`
})

function labelFor(day: Day) {
  const when = dateLong.format(new Date(`${day.date}T00:00:00Z`))
  if (!day.count) return `${when} — no contributions`
  return `${when} — ${day.count} contribution${day.count === 1 ? '' : 's'}`
}

function shortDate(date: string) {
  return dateShort.format(new Date(`${date}T00:00:00Z`))
}

function showTip(day: Day, event: Event) {
  const cell = event.currentTarget as HTMLElement | null
  const host = rootEl.value
  if (!cell || !host) return

  const hostRect = host.getBoundingClientRect()
  const cellRect = cell.getBoundingClientRect()
  const rawX = cellRect.left - hostRect.left + cellRect.width / 2
  const maxX = Math.max(72, hostRect.width - 72)

  tip.value = {
    day,
    x: Math.min(Math.max(rawX, 72), maxX),
    y: cellRect.top - hostRect.top
  }
}

function hideTip() {
  tip.value = null
}

function focusCell(index: number) {
  const next = gridEl.value?.querySelector<HTMLElement>(`[data-cell="${index}"]`)
  if (!next) return
  focusIdx.value = index
  next.focus({ preventScroll: true })
}

function onKey(event: KeyboardEvent) {
  const span = layout.value
  if (!span.cells.length) return

  let next = focusIdx.value
  switch (event.key) {
    case 'ArrowRight':
      next += 7
      break
    case 'ArrowLeft':
      next -= 7
      break
    case 'ArrowDown':
      next += 1
      break
    case 'ArrowUp':
      next -= 1
      break
    case 'Home':
      next = span.first
      break
    case 'End':
      next = span.last
      break
    case 'PageDown':
      next += 28
      break
    case 'PageUp':
      next -= 28
      break
    default:
      return
  }

  event.preventDefault()
  focusCell(Math.min(span.last, Math.max(span.first, next)))
}

watch(
  () => props.year,
  () => {
    focusIdx.value = layout.value.first
    hideTip()
  }
)

onMounted(() => {
  focusIdx.value = layout.value.first
  if (!('IntersectionObserver' in window)) {
    inView.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0]?.isIntersecting) return
      inView.value = true
      observer?.disconnect()
      observer = null
    },
    { threshold: 0.15 }
  )

  if (rootEl.value) observer.observe(rootEl.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div
    ref="rootEl"
    class="gh-graph"
    :class="{ 'is-in': inView, 'is-empty': !layout.cells.length }"
  >
    <div v-if="layout.cells.length" class="gh-scroll">
      <div class="gh-chart">
        <div class="gh-weekdays" aria-hidden="true">
          <span v-for="(day, i) in WEEKDAYS" :key="i">{{ day }}</span>
        </div>

        <div class="gh-plot">
          <div class="gh-months" aria-hidden="true">
            <span v-for="(month, i) in layout.months" :key="i">{{ month }}</span>
          </div>

          <div
            :key="year"
            ref="gridEl"
            class="gh-grid"
            role="group"
            :aria-label="summary"
            @keydown="onKey"
          >
            <template v-for="cell in layout.cells" :key="cell.index">
              <span v-if="!cell.day" class="gh-blank" aria-hidden="true" />
              <button
                v-else
                type="button"
                class="gh-cell"
                :class="`gh-cell--${cell.day.level}`"
                :data-cell="cell.index"
                :style="{ '--col': cell.col, '--row': cell.row }"
                :tabindex="focusIdx === cell.index ? 0 : -1"
                :aria-label="labelFor(cell.day)"
                @mouseenter="showTip(cell.day, $event)"
                @mouseleave="hideTip()"
                @focus="showTip(cell.day, $event)"
                @blur="hideTip()"
                @click="showTip(cell.day, $event)"
              />
            </template>
          </div>
        </div>
      </div>
    </div>

    <p v-else class="gh-empty">No activity recorded for this span yet.</p>

    <div
      v-if="tip"
      class="gh-tip"
      :style="{ '--x': `${tip.x}px`, '--y': `${tip.y}px` }"
      aria-hidden="true"
    >
      <span class="gh-tip__count">{{ tip.day.count }}</span>
      <span class="gh-tip__meta">{{ tip.day.count === 1 ? 'contribution' : 'contributions' }} · {{ shortDate(tip.day.date) }}</span>
    </div>
  </div>
</template>
