<script setup lang="ts">
interface Day {
  date: string
  count: number
  level: number
}

interface Payload {
  year: string
  total: number
  days: Day[]
  source: 'github' | 'snapshot'
  updatedAt: string
}

const { data: initial } = await useFetch<Payload>('/api/contributions', {
  key: 'gh-contributions',
  query: { y: 'last' },
  default: () => null
})

const cache = shallowReactive<Record<string, Payload>>({})
if (initial.value) cache[initial.value.year] = initial.value

const currentYear = useState('gh-year', () => new Date().getFullYear())

const tabs = computed(() => [
  { id: 'last', label: 'Last 12 months' },
  { id: String(currentYear.value), label: String(currentYear.value) },
  { id: String(currentYear.value - 1), label: String(currentYear.value - 1) }
])

const active = ref('last')
const payload = ref<Payload | null>(initial.value)
const pending = ref(false)
const failed = ref(false)

async function select(id: string) {
  if (id === active.value) return

  failed.value = false

  if (cache[id]) {
    active.value = id
    payload.value = cache[id]!
    return
  }

  active.value = id
  pending.value = true

  try {
    const response = await $fetch<Payload>('/api/contributions', { query: { y: id } })
    cache[id] = response
    if (active.value === id) payload.value = response
  } catch {
    failed.value = true
    active.value = payload.value?.year ?? 'last'
  } finally {
    pending.value = false
  }
}

function onTabKey(event: KeyboardEvent, index: number) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  event.preventDefault()

  const dir = event.key === 'ArrowRight' ? 1 : -1
  const next = (index + dir + tabs.value.length) % tabs.value.length
  const list = (event.currentTarget as HTMLElement).parentElement

  select(tabs.value[next]!.id)
  nextTick(() => list?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus())
}

const stats = computed(() => {
  const days = payload.value?.days ?? []
  let activeDays = 0
  let streak = 0
  let best = 0
  let busiest: Day | null = null

  for (const day of days) {
    if (day.count > 0) {
      activeDays += 1
      streak += 1
      if (streak > best) best = streak
    } else {
      streak = 0
    }

    if (!busiest || day.count > busiest.count) busiest = day
  }

  return { activeDays, best, busiest }
})

const caption = computed(() => {
  if (!payload.value) return 'contributions'
  return payload.value.year === 'last'
    ? 'contributions in the last 12 months'
    : `contributions in ${payload.value.year}`
})

const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC'
})

const busiestLabel = computed(() => {
  const day = stats.value.busiest
  if (!day) return ''
  return shortDate.format(new Date(`${day.date}T00:00:00Z`))
})
</script>

<template>
  <section id="github" class="gh">
    <div class="gh-head">
      <h2 class="meta">GITHUB</h2>
      <p class="meta gh-head__note">Open by default</p>
      <p class="meta gh-head__index" aria-hidden="true">/05</p>
    </div>

    <div class="gh-body">
      <div class="gh-lead">
        <p class="meta gh-kicker">PUBLIC WORK / CONTRIBUTIONS</p>

        <p class="gh-total" :class="{ 'is-pending': pending }">
          <span class="sr-only">{{ payload?.total ?? 0 }} {{ caption }}</span>
          <CountUp v-if="payload" :value="payload.total" aria-hidden="true" />
          <span v-else aria-hidden="true">—</span>
        </p>

        <p class="gh-caption">{{ caption }}</p>

        <p class="gh-copy" data-reveal>
          Every system on this page is built in the open. The graph is the audit trail — agents, retrieval,
          developer tooling, and the observability that keeps them honest.
        </p>

        <dl class="gh-facts" data-reveal style="--d: 90ms">
          <div>
            <dt>Active days</dt>
            <dd>{{ stats.activeDays }}</dd>
          </div>
          <div>
            <dt>Longest streak</dt>
            <dd>{{ stats.best }}<small>d</small></dd>
          </div>
          <div>
            <dt>Busiest day</dt>
            <dd>{{ stats.busiest?.count ?? 0 }}<small class="gh-facts__date">{{ busiestLabel }}</small></dd>
          </div>
        </dl>

        <a
          class="gh-link"
          href="https://github.com/Ramakrishna1967"
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="OPEN"
          data-magnetic
          data-reveal
          style="--d: 160ms"
        >
          <span>Explore the repositories</span>
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="0.9" aria-hidden="true">
            <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
          </svg>
        </a>
      </div>

      <div class="gh-board" data-reveal style="--d: 120ms">
        <div class="gh-tabs" role="tablist" aria-label="Contribution range">
          <button
            v-for="(tab, i) in tabs"
            :key="tab.id"
            type="button"
            class="gh-tab"
            role="tab"
            :id="`gh-tab-${tab.id}`"
            aria-controls="gh-panel"
            :aria-selected="active === tab.id"
            :tabindex="active === tab.id ? 0 : -1"
            @click="select(tab.id)"
            @keydown="onTabKey($event, i)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div id="gh-panel" role="tabpanel" :aria-labelledby="`gh-tab-${active}`">
          <GithubGraph
            v-if="payload"
            :key="payload.year"
            :days="payload.days"
            :year="payload.year"
            :total="payload.total"
            :class="{ 'is-pending': pending }"
          />

          <div class="gh-legend">
            <span class="gh-source">
              <i :class="{ 'is-live': payload?.source === 'github' }" aria-hidden="true" />
              {{ payload?.source === 'github' ? 'Synced with GitHub' : 'Committed snapshot' }}
            </span>

            <span class="gh-legend__scale" aria-hidden="true">
              <span>Less</span>
              <i class="gh-swatch gh-swatch--0" />
              <i class="gh-swatch gh-swatch--1" />
              <i class="gh-swatch gh-swatch--2" />
              <i class="gh-swatch gh-swatch--3" />
              <i class="gh-swatch gh-swatch--4" />
              <span>More</span>
            </span>
          </div>

          <p v-if="failed" class="gh-error" role="status">Couldn’t load that range. Showing the last synced data.</p>
        </div>
      </div>
    </div>
  </section>
</template>
