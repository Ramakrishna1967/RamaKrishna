<script setup lang="ts">
import '~/assets/css/main.css'

const requestUrl = useRequestURL()
const canonical = new URL('/', requestUrl.origin).href
const image = new URL('/og-image.png', requestUrl.origin).href
const description =
  'Multi-agent systems, graph RAG, developer tools and production observability. Founder of SHADOW, agents for your PC.'

useHead({
  link: [{ rel: 'canonical', href: canonical }],
  meta: [
    { property: 'og:url', content: canonical },
    { property: 'og:image', content: image },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: 'Rama Krishna · AI Engineer' },
    { name: 'twitter:title', content: 'Rama Krishna · AI Engineer' },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
    { name: 'twitter:image:alt', content: 'Rama Krishna · AI Engineer' }
  ]
})
</script>

<template>
  <div class="site">
    <a class="skip" href="#main">Skip to content</a>

    <BackgroundCanvas />
    <GrainOverlay />
    <SvgFilters />

    <Preloader />
    <SiteHeader />

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>

    <ScrollHud />
    <PerfHud />
    <CursorFollower />
  </div>
</template>
