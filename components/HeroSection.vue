<script setup lang="ts">
import { hero, profile } from '~/data/content'

const { scrollTo } = useSmoothScroll()
const loaded = useState('loaded', () => false)
</script>

<template>
  <section id="hero" class="hero" :class="{ 'is-loaded': loaded }">
    <div class="hero-inner">
      <div class="hero-head">
        <div class="hero-head__mark">
          <BrandMark :size="58" />
        </div>

        <div class="hero-head__name">
          <p>RAMA<br />KRISHNA</p>
          <span class="hero-head__role">AI ENGINEER</span>
        </div>

        <div class="hero-head__infos">
          <p v-for="(line, i) in [hero.info, hero.info2]" :key="i">
            {{ line[0] }}<br />{{ line[1] }}
          </p>
        </div>
      </div>

      <h1 class="sr-only">Rama Krishna — AI Engineer. Multi-agent systems, graph RAG and production observability.</h1>

      <ParticleTitle text="RAMA KRISHNA" />

      <div class="hero-bottom">
        <button class="hero-scroll" type="button" data-cursor="SCROLL" @click="scrollTo('#about')">
          <span>{{ hero.scroll }}</span>
          <span class="hero-scroll__line" aria-hidden="true" />
        </button>
        <p class="hero-indicator">{{ hero.indicator }}</p>
      </div>

      <div class="hero-status">
        <span class="dot" aria-hidden="true" />
        <span>{{ profile.status }}</span>
      </div>
    </div>
  </section>
</template>
