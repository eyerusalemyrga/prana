<script setup>
import { onMounted, ref } from 'vue';

const status = ref('Checking API…');
onMounted(async () => {
  try {
    const response = await fetch('/api/health');
    const result = await response.json();
    status.value = response.ok ? 'API connected' : `API ${result.status}`;
  } catch {
    status.value = 'API unavailable';
  }
});
</script>

<template>
  <main class="page">
    <header class="topbar"><div class="brand-mark">P</div><span class="brand">Prana</span><span class="tag">CLIENT & FINANCE</span></header>
    <section class="welcome">
      <p class="eyebrow">CLIENT MANAGEMENT AND FINANCIAL TRACKING</p>
      <h1>Clarity for every<br /><em>client relationship.</em></h1>
      <p class="intro">Manage organizations, services, agreements and financial activity in one dependable workspace.</p>
      <div class="status"><span class="dot"></span>{{ status }}</div>
    </section>
    <footer>Built for Ethiopian health facilities <span>·</span> ETB</footer>
  </main>
</template>
