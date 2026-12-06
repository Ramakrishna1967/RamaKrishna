export default defineNuxtConfig({
  ssr: true,
  devtools: { enabled: false },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Rama Krishna · AI Engineer',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#000000' },
        {
          name: 'description',
          content:
            'Rama Krishna · AI Engineer. I build systems that don\u2019t get to fail quietly: multi-agent systems, graph RAG, developer tools and production observability. Founder of SHADOW.'
        },
        { name: 'author', content: 'Rama Krishna' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Rama Krishna' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:title', content: 'Rama Krishna · AI Engineer' },
        {
          property: 'og:description',
          content:
            'Multi-agent systems, graph RAG, developer tools and production observability. Founder of SHADOW, agents for your PC.'
        },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:site', content: '@1967krish' },
        { name: 'twitter:creator', content: '@1967krish' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/GeneralSans-600.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/GeneralSans-400.woff2', crossorigin: 'anonymous' }
      ],
      script: [
        {
          innerHTML:
            "document.documentElement.classList.add('js-ready');window.setTimeout(function(){if(!document.documentElement.classList.contains('site-ready')){document.documentElement.classList.add('js-fallback')}},6000)",
          tagPosition: 'head'
        }
      ],
      noscript: [
        {
          innerHTML:
            '<style>[data-reveal]{opacity:1!important;transform:none!important}.gh-cell{opacity:1!important;animation:none!important}.line-mask>span{transform:none!important}</style>'
        }
      ]
    }
  },
  nitro: {
    compressPublicAssets: true
  },
  experimental: {
    appManifest: false,
    payloadExtraction: false
  }
})
