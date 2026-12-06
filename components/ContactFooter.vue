<script setup lang="ts">
import { footer, profile } from '~/data/content'

const { scrollTo } = useSmoothScroll()

function go(href: string) {
  scrollTo(href)
}
</script>

<template>
  <footer id="contact" class="footer">
    <div class="footer-content">
      <div class="footer-top">
        <p class="meta">{{ footer.indicator }}</p>
        <p class="meta footer-top__label">{{ footer.label }}</p>
        <p class="meta footer-top__brand">{{ footer.brand }}</p>
      </div>

      <div class="footer-main">
        <p class="footer-heading fx-text" data-reveal>
          {{ footer.heading[0] }}<br />{{ footer.heading[1] }}
        </p>

        <div class="footer-email">
          <span class="footer-email__label">E:</span>
          <a class="footer-email__link" :href="`mailto:${profile.email}`" data-cursor="MAIL" data-magnetic>{{ profile.email }}</a>
        </div>

        <div class="footer-separator" />

        <div class="footer-cols">
          <div class="footer-mark">
            <BrandMark :size="48" />
            <p class="meta">AI ENGINEER<br />MULTI-AGENT · GRAPH RAG<br />OBSERVABILITY</p>
          </div>

          <nav class="footer-nav" aria-label="Footer">
            <button v-for="item in footer.nav" :key="item.href" type="button" @click="go(item.href)">
              <span>{{ item.label }}</span>
              <span class="footer-nav__ghost" aria-hidden="true">{{ item.label }}</span>
            </button>
          </nav>

          <div class="footer-social">
            <a
              v-for="item in footer.socials"
              :key="item.href"
              :href="item.href"
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="OPEN"
            >
              <span>{{ item.label }}</span>
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="0.9" aria-hidden="true">
                <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
              </svg>
            </a>
          </div>

          <div class="footer-status">
            <span class="dot" aria-hidden="true" />
            <p class="meta">{{ profile.status }}<br />{{ profile.location }}</p>
          </div>
        </div>

        <div class="footer-wordmark" aria-hidden="true">{{ footer.brand }}</div>

        <div class="footer-credits">
          <span>{{ footer.credits }}</span>
          <span>{{ footer.copyright }}</span>
          <button type="button" @click="go('#hero')">BACK TO TOP ↑</button>
        </div>
      </div>
    </div>
  </footer>
</template>
