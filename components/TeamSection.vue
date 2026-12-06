<script setup lang="ts">
import { team } from '~/data/content'

const active = ref(-1)

const tones = ['rama', 'shadow', 'open']
</script>

<template>
  <section id="team" class="team" :class="{ 'has-active': active >= 0 }">
    <div class="team-bg" aria-hidden="true">
      <div class="team-bg__wash" />
      <div class="team-portraits">
        <figure
          v-for="(member, i) in team.members"
          :key="member.name"
          class="portrait"
          :class="[`portrait--${tones[i]}`, { 'is-active': active === i }]"
        >
          <span class="portrait__halo" />
          <span class="portrait__head" />
          <span class="portrait__shoulders" />
          <span class="portrait__scan" />
        </figure>
      </div>
      <div class="team-bg__grid" />
      <div class="team-bg__fade" />
    </div>

    <div class="team-content">
      <div class="team-top">
        <p class="meta">/06</p>
        <p class="meta team-top__label">RAMA KRISHNA</p>
        <h2 class="meta team-top__title">THE TEAM</h2>
      </div>

      <p class="team-intro" data-reveal data-split>{{ team.intro }}</p>

      <div class="team-members">
        <article
          v-for="(member, i) in team.members"
          :key="member.name"
          class="team-member"
          :class="{ 'is-active': active === i }"
          @mouseenter="active = i"
          @mouseleave="active = -1"
        >
          <p class="meta team-member__role">{{ member.role }}</p>
          <h3 class="team-member__name">{{ member.name }}</h3>
          <p class="team-member__line">{{ member.line }}</p>
          <a class="team-member__link" :href="member.link" :target="member.link.startsWith('http') ? '_blank' : undefined" rel="noopener noreferrer" data-cursor="OPEN">
            {{ member.linkLabel }}
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
              <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
            </svg>
          </a>
        </article>
      </div>

      <div class="team-foot">
        <span>AVAILABLE FOR IMPACT ROLES</span>
        <span>REMOTE · INDIA</span>
        <span>EST. 2024</span>
      </div>
    </div>
  </section>
</template>
