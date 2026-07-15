<script setup lang="ts">
const { attack, decay, sustain, release } = useAudioEngine()

function formatSeconds(v: number) {
  return v.toFixed(2)
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Envelope</div>
    <div class="control-row">
      <Knob v-model="attack" :min="0.001" :max="3" log size="sm" label="Attack" unit="s" :formatter="formatSeconds" />
      <Knob v-model="decay" :min="0.001" :max="3" log size="sm" label="Decay" unit="s" :formatter="formatSeconds" />
      <Knob v-model="sustain" :min="0" :max="1" size="sm" label="Sustain" :decimals="2" />
      <Knob v-model="release" :min="0.001" :max="5" log size="sm" label="Release" unit="s" :formatter="formatSeconds" />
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
  gap: 1.1rem;
}
</style>
