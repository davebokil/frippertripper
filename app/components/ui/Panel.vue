<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    compact?: boolean
  }>(),
  { title: '', compact: false }
)
</script>

<template>
  <section class="panel metal-surface" :class="{ compact }">
    <div class="weathering" aria-hidden="true" />
    <div class="rivet rivet-tl" />
    <div class="rivet rivet-tr" />
    <div class="rivet rivet-bl" />
    <div class="rivet rivet-br" />
    <div v-if="title || $slots.actions" class="panel-header">
      <h2 v-if="title" class="panel-title">
        <span>{{ title }}</span>
      </h2>
      <div v-if="$slots.actions" class="panel-actions">
        <slot name="actions" />
      </div>
    </div>
    <div class="panel-body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.panel {
  position: relative;
  min-width: 0;
  border-radius: 6px;
  padding: 1.75rem 1.5rem 1.5rem;
  box-shadow:
    inset 0 1px 0 var(--highlight),
    inset 0 -6px 14px var(--shadow-deep),
    0 10px 24px var(--shadow-soft);
  border: 1px solid var(--metal-900);
  overflow: hidden;
}

.panel.compact {
  padding: 1.1rem 1.1rem 0.9rem;
}

.panel.compact .panel-header {
  margin-bottom: 0.6rem;
}

.panel.compact .panel-body {
  gap: 0.75rem;
}

/* found-in-a-shed weathering: fine oxidation grain, bloom stains bleeding
   from the corners/rivets, drip streaks, and a grimy edge vignette, all
   layered with multiply so the rust reads as part of the metal, not a sticker */
.weathering {
  position: absolute;
  inset: 0;
  pointer-events: none;
  mix-blend-mode: multiply;
  opacity: 0.92;
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch' result='t'/%3E%3CfeColorMatrix in='t' type='matrix' values='0 0 0 0 0.62  0 0 0 0 0.32  0 0 0 0 0.16  0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),
    radial-gradient(ellipse 90px 160px at 4% 2%, rgba(140, 71, 31, 0.4), transparent 70%),
    radial-gradient(ellipse 70px 140px at 97% 3%, rgba(107, 52, 25, 0.32), transparent 70%),
    radial-gradient(circle at 22% 78%, rgba(173, 92, 43, 0.16) 0%, transparent 42%),
    radial-gradient(circle at 82% 55%, rgba(107, 52, 25, 0.18) 0%, transparent 46%),
    radial-gradient(circle at 55% 15%, rgba(198, 122, 69, 0.1) 0%, transparent 38%),
    radial-gradient(ellipse at center, transparent 55%, rgba(20, 12, 6, 0.3) 100%);
  background-repeat: repeat, no-repeat, no-repeat, no-repeat, no-repeat, no-repeat, no-repeat;
  background-size: 190px 190px, auto, auto, auto, auto, auto, auto;
}

.panel-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 0 1.25rem;
}

.panel-actions {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
}

.panel-title {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--paper-dim);
  text-align: center;
  letter-spacing: 0.28em;
}

.panel-title span {
  padding: 0.2rem 0.9rem;
  border-top: 1px solid var(--metal-600);
  border-bottom: 1px solid var(--metal-950);
}

.panel-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  min-width: 0;
}

.rivet {
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, var(--metal-400), var(--metal-900) 70%);
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.6);
}

.rivet::after {
  content: '';
  position: absolute;
  inset: -13px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(140, 71, 31, 0.4) 0%, rgba(107, 52, 25, 0.16) 45%, transparent 72%);
  mix-blend-mode: multiply;
}
.rivet-tl { top: 10px; left: 10px; }
.rivet-tr { top: 10px; right: 10px; }
.rivet-bl { bottom: 10px; left: 10px; }
.rivet-br { bottom: 10px; right: 10px; }
</style>
