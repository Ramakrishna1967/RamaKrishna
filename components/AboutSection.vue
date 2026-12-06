<script setup lang="ts">
import { about, showreel } from '~/data/content'

const reelOpen = ref(false)
</script>

<template>
  <section id="about" class="about">
    <div class="about-top">
      <p class="meta">{{ about.indicator }}</p>
      <h2 class="meta about-top__label">{{ about.label }}</h2>
      <p class="meta about-top__slogan">{{ about.slogan }}</p>
    </div>

    <p class="about-headline fx-text" data-reveal>
      {{ about.headline }}
    </p>

    <div class="about-reel" data-reveal>
      <div class="reel-label">
        <h3>{{ about.reelLabel }}</h3>
        <p>{{ about.reelRange }}</p>
      </div>

      <button class="reel" type="button" :aria-label="about.reelCta" aria-haspopup="dialog" data-cursor="PLAY" @click="reelOpen = true">
        <div class="reel-media">
          <ReelCanvas :playing="!reelOpen" quality="thumb" />
        </div>
        <div class="reel-hud" aria-hidden="true">
          <span class="reel-rec"><i /> REC</span>
          <span>REEL / 2026</span>
        </div>
        <div class="reel-play" aria-hidden="true">
          <span class="reel-play__icon">
            <svg viewBox="0 0 14 16" fill="currentColor"><path d="M2 1.5v13L12.5 8z" /></svg>
          </span>
          <span>PLAY</span>
        </div>
        <div class="reel-cta" aria-hidden="true">
          <div class="reel-cta__track">
            <span v-for="n in 6" :key="n" class="reel-cta__item">{{ about.reelCta }}</span>
          </div>
        </div>
      </button>
    </div>

    <div class="about-details">
      <div class="about-focus">
        <p class="meta about-focus__index">{{ about.focus.indicator }}</p>
        <h3 class="meta about-focus__label">{{ about.focus.label }}</h3>
        <div class="about-focus__copy" data-reveal>
          <p v-for="(p, i) in about.focus.paragraphs" :key="i">{{ p }}</p>
        </div>
      </div>

      <div class="about-records">
        <h3 class="meta about-records__label">{{ about.records.label }}</h3>
        <ul class="records">
          <li v-for="(item, i) in about.records.items" :key="item.value" data-reveal :style="{ '--d': `${i * 70}ms` }">
            <span class="records__label">{{ item.label }}</span>
            <span class="records__value">{{ item.value }}</span>
            <span class="records__year">{{ item.year }}</span>
          </li>
        </ul>
      </div>
    </div>

    <ShowreelOverlay :open="reelOpen" :chapters="showreel.chapters" :duration="showreel.duration" @close="reelOpen = false" />
  </section>
</template>
