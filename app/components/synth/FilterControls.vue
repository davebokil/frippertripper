<script setup lang="ts">
const { filterCutoff, filterResonance } = useAudioEngine()

function formatHz(v: number) {
  return v >= 1000 ? (v / 1000).toFixed(2) + 'k' : Math.round(v).toString()
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Filter</div>
    <div class="control-row">
      <Knob v-model="filterCutoff" :min="20" :max="20000" log label="Cutoff" unit="Hz" :formatter="formatHz" />
      <Knob v-model="filterResonance" :min="0.1" :max="20" label="Resonance" :decimals="1" />
    </div>
  </div>
</template>

<style scoped>
.control-group {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  align-items: center;
}

.control-group-label {
  font-size: 0.62rem;
  color: var(--mustard-500);
}

.control-row {
  display: flex;
  gap: 1.5rem;
}
</style>
