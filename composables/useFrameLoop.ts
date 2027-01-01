type FrameTask = (now: number, dt: number) => void

interface Entry {
  task: FrameTask
  enabled: () => boolean
}

const entries = new Set<Entry>()
let raf = 0
let last = 0
let running = false

function tick(now: number) {
  if (!entries.size) {
    running = false
    raf = 0
    return
  }

  raf = requestAnimationFrame(tick)

  if (typeof document !== 'undefined' && document.hidden) return

  const dt = Math.min(64, Math.max(1, now - last || 16.7))
  last = now

  for (const entry of entries) {
    if (!entry.enabled()) continue
    try {
      entry.task(now, dt)
    } catch {
      // one broken canvas must never take the whole frame down
    }
  }
}

function start() {
  if (running || typeof window === 'undefined') return
  running = true
  last = performance.now()
  raf = requestAnimationFrame(tick)
}

function stop() {
  if (!raf) return
  cancelAnimationFrame(raf)
  raf = 0
  running = false
}

/**
 * One requestAnimationFrame loop for every canvas on the page.
 * A task only pays for the work it draws, and can opt out per frame
 * (offscreen, paused, reduced motion) with the `enabled` predicate.
 */
export function useFrameLoop(task: FrameTask, enabled: () => boolean = () => true) {
  const entry: Entry = { task, enabled }

  onMounted(() => {
    entries.add(entry)
    start()
  })

  onBeforeUnmount(() => {
    entries.delete(entry)
    if (!entries.size) stop()
  })
}
