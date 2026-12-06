<script setup lang="ts">
import { cases } from '~/data/content'

const count = cases.length
</script>

<template>
  <section id="cases" class="cases">
    <h2 class="sr-only">Selected projects</h2>

    <article
      v-for="(item, i) in cases"
      :key="item.title"
      class="case"
      :class="`case--${item.art}`"
      :style="{ zIndex: i + 1 }"
    >
      <div class="case-pin">
        <div class="case-media" aria-hidden="true">
          <CaseArt :variant="item.art" />
        </div>

        <div class="case-topline">
          <span>SELECTED WORK</span>
          <span class="case-topline__count">{{ String(i + 1).padStart(2, '0') }} / {{ String(count).padStart(2, '0') }}</span>
        </div>

        <h3 class="case-name fx-text">{{ item.title }}</h3>

        <ul class="case-thumbs" aria-hidden="true">
          <li
            v-for="(thumb, j) in item.thumbs"
            :key="thumb.label"
            class="case-thumb"
            :class="`case-thumb--${thumb.tone}`"
            :style="{ '--i': j }"
          >
            <span class="case-thumb__bar">
              <i /><i /><i />
            </span>
            <span class="case-thumb__label">{{ thumb.label }}</span>
            <span class="case-thumb__lines"><i /><i /><i /><i /></span>
          </li>
        </ul>

        <div class="case-foot">
          <dl class="case-metas">
            <div>
              <dt>TYPE</dt>
              <dd>{{ item.type }}</dd>
            </div>
            <div>
              <dt>YEAR</dt>
              <dd>{{ item.year }}</dd>
            </div>
            <div>
              <dt>ROLE</dt>
              <dd>{{ item.role }}</dd>
            </div>
            <div class="case-metas__stack">
              <dt>STACK</dt>
              <dd>{{ item.tags.slice(0, 3).join(' / ') }}</dd>
            </div>
          </dl>

          <a class="case-link" :href="item.url" target="_blank" rel="noopener noreferrer">
            <span>{{ item.repo ? 'MICROSOFT STORE' : 'SEE LIVE' }}</span>
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
              <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
            </svg>
          </a>
        </div>

        <p class="case-note">{{ item.desc }}</p>
      </div>
    </article>
  </section>
</template>
