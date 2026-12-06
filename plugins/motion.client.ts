import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.server) return

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const lenis = new Lenis({
    duration: reduce ? 0.1 : 1.12,
    smoothWheel: !reduce,
    wheelMultiplier: 1,
    touchMultiplier: 1.5,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
  })

  gsap.registerPlugin(ScrollTrigger)
  ScrollTrigger.config({ ignoreMobileResize: true })

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000)
  })
  gsap.ticker.lagSmoothing(0)

  // DOM work waits for hydration to finish. Mutating classes while a reload
  // restores scroll is the classic way to create a hydration mismatch.
  let started = false
  const start = () => {
    if (started) return
    started = true

    // ---- reveal ---------------------------------------------------------
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          })
        },
        { threshold: 0.08, rootMargin: '0px 0px -8% 0px' }
      )
      targets.forEach((el) => io.observe(el))
    } else {
      targets.forEach((el) => el.classList.add('is-in'))
    }

    if (!reduce) {
      // ---- case stack ---------------------------------------------------
      const articles = Array.from(document.querySelectorAll<HTMLElement>('.case'))

      articles.forEach((article, i) => {
        const pin = article.querySelector<HTMLElement>('.case-pin')
        const media = article.querySelector<HTMLElement>('.case-media')
        const name = article.querySelector<HTMLElement>('.case-name')
        const isLast = i === articles.length - 1

        gsap.fromTo(
          name,
          { yPercent: 9 },
          {
            yPercent: -7,
            ease: 'none',
            scrollTrigger: {
              trigger: article,
              start: 'top top',
              end: 'bottom top',
              scrub: true
            }
          }
        )

        if (!isLast && pin && media) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: article,
              start: 'top top',
              end: 'bottom top',
              scrub: true
            }
          })
          tl.to(pin, { scale: 0.94, yPercent: -3, ease: 'none' }, 0)
          tl.to(media, { filter: 'brightness(0.42) saturate(0.85)', ease: 'none' }, 0)
          tl.to(name, { opacity: 0.15, ease: 'none' }, 0)
        }
      })

      // ---- showreel parallax -------------------------------------------
      gsap.fromTo(
        '.reel-media canvas',
        { scale: 1.16, yPercent: -3 },
        {
          scale: 1.16,
          yPercent: 3,
          ease: 'none',
          scrollTrigger: {
            trigger: '.about-reel',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      )

      // ---- service rows drift ------------------------------------------
      document.querySelectorAll<HTMLElement>('[data-service-row]').forEach((row, i) => {
        const dir = i % 2 === 0 ? 1 : -1
        gsap.fromTo(
          row,
          { xPercent: dir * 2.6 },
          {
            xPercent: dir * -2.6,
            ease: 'none',
            scrollTrigger: {
              trigger: '.services',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      })

      // ---- team portraits ----------------------------------------------
      gsap.fromTo(
        '.team-portraits',
        { yPercent: -4 },
        {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: '.team',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      )

      // ---- footer wordmark ---------------------------------------------
      gsap.fromTo(
        '.footer-wordmark',
        { xPercent: 1.2 },
        {
          xPercent: -1.2,
          ease: 'none',
          scrollTrigger: {
            trigger: '.footer',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true
          }
        }
      )
    }

    // deep link helper: /?to=about (handy for review + sharing)
    const params = new URLSearchParams(window.location.search)
    const target = params.get('to')
    if (target) {
      window.setTimeout(() => {
        const el = document.getElementById(target)
        if (el) lenis.scrollTo(el, { immediate: true })
      }, 3400)
    }

    ScrollTrigger.refresh()
    if (document.fonts?.ready) document.fonts.ready.then(() => ScrollTrigger.refresh())
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true })
    window.setTimeout(() => ScrollTrigger.refresh(), 2600)
  }

  if (nuxtApp.isHydrating) {
    nuxtApp.hooks.hookOnce('app:suspense:resolve', start)
    window.setTimeout(start, 3200)
  } else {
    start()
  }

  ;(window as any).__lenis = lenis
  ;(window as any).__gsap = gsap

  return {
    provide: {
      lenis
    }
  }
})
