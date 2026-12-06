<script setup lang="ts">
import { services } from '~/data/content'
</script>

<template>
  <section id="services" class="services">
    <div class="services-head">
      <h2 class="meta">SERVICES</h2>
      <p class="meta services-head__note">Every technical layer of a system</p>
      <p class="meta services-head__index" aria-hidden="true">/04</p>
    </div>

    <ul class="sr-only">
      <li v-for="service in services" :key="service.index">
        {{ service.title }} — {{ service.body }}
      </li>
    </ul>

    <div class="services-list" aria-hidden="true">
      <div
        v-for="(service, i) in services"
        :key="service.index"
        class="service-row"
        :style="{ '--i': i }"
        data-service-row
      >
        <span class="service-row__index">{{ service.index }}</span>
        <span class="service-row__title">{{ service.title }}</span>
        <span class="service-row__meta">{{ service.items.slice(0, 2).join(' · ') }}</span>
      </div>
    </div>
  </section>
</template>
