export function useSmoothScroll() {
  const nuxtApp = useNuxtApp() as any
  const lenis = computed(() => nuxtApp.$lenis)

  function scrollTo(target: string | number) {
    const instance = nuxtApp.$lenis
    if (!instance) {
      if (typeof target === 'string') {
        const el = document.querySelector(target)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      } else {
        window.scrollTo({ top: target, behavior: 'smooth' })
      }
      return
    }
    instance.scrollTo(target, { duration: 1.4, offset: 0 })
  }

  return { lenis, scrollTo }
}
