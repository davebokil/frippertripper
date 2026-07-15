<script setup lang="ts">
const { limiterThreshold, limiterCeiling, limiterReduction } = useAudioEngine()

function formatDb(v: number) {
  return v.toFixed(1)
}
</script>

<template>
  <Panel title="Grenzwert">
    <div class="limiter-row">
      <Knob v-model="limiterThreshold" :min="-24" :max="0" label="Threshold" unit="dB" :formatter="formatDb" />
      <Knob v-model="limiterCeiling" :min="-24" :max="0" label="Ceiling" unit="dB" :formatter="formatDb" />
      <GRMeter :reduction-db="limiterReduction" label="Attenuation" />
    </div>
  </Panel>
</template>

<style scoped>
.limiter-row {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 2.5rem;
  padding: 0.5rem 0 0.25rem;
}
</style>
