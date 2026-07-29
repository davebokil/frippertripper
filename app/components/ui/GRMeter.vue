<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** current gain reduction in dB, 0 or negative */
    reductionDb: number
    maxDb?: number
    segments?: number
    label?: string
    compact?: boolean
  }>(),
  { maxDb: 24, segments: 10, label: 'Attenuation', compact: false }
)

const litCount = computed(() => {
  const magnitude = Math.min(props.maxDb, Math.abs(props.reductionDb))
  return Math.round((magnitude / props.maxDb) * props.segments)
})

// zones read top (light reduction, fine) to bottom (heavy reduction, hot)
function zoneColor(indexFromTop: number) {
  const fromBottom = props.segments - indexFromTop
  if (fromBottom <= 2) return 'red'
  if (fromBottom <= 4) return 'amber'
  return 'green'
}

const readout = computed(() => (props.reductionDb <= -0.05 ? props.reductionDb.toFixed(1) : '0.0'))
</script>

<template>
  <div class="gr-meter" :class="{ compact }">
    <div class="gr-ladder">
      <span
        v-for="i in segments"
        :key="i"
        class="gr-seg"
        :class="[zoneColor(i - 1), { lit: i <= litCount }]"
      />
    </div>
    <div class="gr-readout readout">{{ readout }}<span class="unit">dB</span></div>
    <div class="gr-label label">{{ label }}</div>
  </div>
</template>

<style scoped>
.gr-meter {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.gr-ladder {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px;
  background: var(--metal-950);
  border-radius: 3px;
  box-shadow: inset 0 1px 4px var(--shadow-deep);
  border: 1px solid var(--metal-900);
}

.gr-seg {
  width: 34px;
  height: 9px;
  border-radius: 1px;
  background: #241c18;
  box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.6);
  transition: background 0.05s linear, box-shadow 0.05s linear;
}

.compact .gr-ladder {
  padding: 4px;
  gap: 2px;
}

.compact .gr-seg {
  width: 26px;
  height: 6px;
}

.gr-seg.lit.green {
  background: var(--signal-green-lit);
  box-shadow: 0 0 4px 1px rgba(126, 224, 138, 0.55);
}
.gr-seg.lit.amber {
  background: var(--mustard-500);
  box-shadow: 0 0 4px 1px rgba(209, 164, 69, 0.55);
}
.gr-seg.lit.red {
  background: var(--signal-red-lit);
  box-shadow: 0 0 5px 1px rgba(255, 90, 60, 0.6);
}

.gr-readout {
  font-size: 0.7rem;
}
.gr-readout .unit {
  color: var(--paper-dim);
  margin-left: 2px;
  font-size: 0.6rem;
}

.gr-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}
</style>
