import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

function splitWords(el: HTMLElement) {
  if (el.dataset.splitDone === 'true') return []

  const text = el.textContent ?? ''
  if (!text.trim()) return []

  const parts = text.split(/(\s+)/)
  const inners: HTMLElement[] = []

  el.textContent = ''

  for (const part of parts) {
    if (!part) continue

    if (/^\s+$/.test(part)) {
      el.appendChild(document.createTextNode(' '))
      continue
    }

    const mask = document.createElement('span')
    mask.className = 'split-word'

    const inner = document.createElement('span')
    inner.className = 'split-word__inner'
    inner.textContent = part

    mask.appendChild(inner)
    el.appendChild(mask)
    inners.push(inner)
  }

  el.dataset.splitDone = 'true'
  return inners
}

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
      // ---- word-mask reveals -------------------------------------------
      document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
        const inners = splitWords(el)
        if (!inners.length) return

        gsap.from(inners, {
          yPercent: 118,
          duration: 1.05,
          ease: 'power4.out',
          stagger: 0.028,
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true
          }
        })
      })

      // ---- case stack ---------------------------------------------------
      const articles = Array.from(document.querySelectorAll<HTMLElement>('.case'))

      articles.forEach((article, i) => {
        const pin = article.querySelector<HTMLElement>('.case-pin')
        const name = article.querySelector<HTMLElement>('.case-name')
        const shade = article.querySelector<HTMLElement>('.case-shade')
        const thumbs = article.querySelector<HTMLElement>('.case-thumbs')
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

        if (!isLast && pin) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: article,
              start: 'top top',
              end: 'bottom top',
              scrub: true
            }
          })
          tl.to(pin, { scale: 0.94, yPercent: -3, ease: 'none' }, 0)
          if (shade) tl.to(shade, { opacity: 0.72, ease: 'none' }, 0)
          if (name) tl.to(name, { opacity: 0.15, ease: 'none' }, 0)
        }

        // pointer depth on the thumbnail strip — transform only, no filters
        if (pin && thumbs) {
          gsap.set(thumbs, { xPercent: -50, yPercent: -50 })
          const moveX = gsap.quickTo(thumbs, 'x', { duration: 0.9, ease: 'power3.out' })
          const moveY = gsap.quickTo(thumbs, 'y', { duration: 0.9, ease: 'power3.out' })

          pin.addEventListener('pointermove', (event) => {
            const rect = pin.getBoundingClientRect()
            moveX(((event.clientX - rect.left) / rect.width - 0.5) * 28)
            moveY(((event.clientY - rect.top) / rect.height - 0.5) * 20)
          })

          pin.addEventListener('pointerleave', () => {
            moveX(0)
            moveY(0)
          })
        }
      })

      // ---- hero parallax ------------------------------------------------
      gsap.to('.particle-title', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      })

      gsap.to('.hero-head', {
        yPercent: -7,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true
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

      // ---- case art depth ----------------------------------------------
      document.querySelectorAll<HTMLElement>('.case-art').forEach((art) => {
        const article = art.closest('.case')
        if (!article) return
        gsap.fromTo(
          art,
          { scale: 1.07, yPercent: 2 },
          {
            scale: 1,
            yPercent: -2,
            ease: 'none',
            scrollTrigger: {
              trigger: article,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      })

      // ---- github drift -------------------------------------------------
      if (document.querySelector('.gh-body')) {
        gsap.fromTo(
          '.gh-body',
          { yPercent: 2.5 },
          {
            yPercent: -2.5,
            ease: 'none',
            scrollTrigger: {
              trigger: '.gh',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      }

      if (document.querySelector('.gh-head')) {
        gsap.fromTo(
          '.gh-head',
          { yPercent: 4 },
          {
            yPercent: -3,
            ease: 'none',
            scrollTrigger: {
              trigger: '.gh',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      }

      // ---- services head drift -----------------------------------------
      if (document.querySelector('.services-head')) {
        gsap.fromTo(
          '.services-head',
          { yPercent: 6 },
          {
            yPercent: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: '.services',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      }

      // ---- team wash + portrait depth ----------------------------------
      if (document.querySelector('.team-bg__wash')) {
        gsap.fromTo(
          '.team-bg__wash',
          { scale: 1.14, yPercent: -3 },
          {
            scale: 1,
            yPercent: 3,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      }

      document.querySelectorAll<HTMLElement>('.portrait').forEach((portrait, i) => {
        gsap.fromTo(
          portrait,
          { scale: 1.05 + i * 0.012 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team',
              start: 'top bottom',
              end: 'center center',
              scrub: true
            }
          }
        )
      })

      // ---- footer main rise --------------------------------------------
      if (document.querySelector('.footer-main')) {
        gsap.fromTo(
          '.footer-main',
          { yPercent: 3 },
          {
            yPercent: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: '.footer',
              start: 'top 85%',
              end: 'top 35%',
              scrub: true
            }
          }
        )
      }

      // ---- shadow atmosphere drift -------------------------------------
      if (document.querySelector('.shadow-atmosphere')) {
        gsap.fromTo(
          '.shadow-atmosphere',
          { yPercent: 4, scale: 1.04 },
          {
            yPercent: -4,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.shadow',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        )
      }

      // ---- magnetic controls -------------------------------------------
      document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
        const moveX = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3.out' })
        const moveY = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3.out' })

        el.addEventListener('pointermove', (event) => {
          const rect = el.getBoundingClientRect()
          moveX(((event.clientX - rect.left) / rect.width - 0.5) * 14)
          moveY(((event.clientY - rect.top) / rect.height - 0.5) * 10)
        })

        el.addEventListener('pointerleave', () => {
          moveX(0)
          moveY(0)
        })
      })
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
