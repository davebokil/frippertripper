<script setup lang="ts">
// this one EG drives both the VCF (via Filter's Env Amount) and the VCA (via VCA's Env/Gate switch)
const { attack, decay, sustain, release } = useAudioEngine()

function formatSeconds(v: number) {
  return v.toFixed(2)
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Env</div>
    <div class="control-row">
      <Slider compact v-model="attack" :min="0.001" :max="3" log label="A" unit="s" :formatter="formatSeconds" />
      <Slider compact v-model="decay" :min="0.001" :max="3" log label="D" unit="s" :formatter="formatSeconds" />
      <Slider compact v-model="sustain" :min="0" :max="1" label="S" :decimals="2" />
      <Slider compact v-model="release" :min="0.001" :max="5" log label="R" unit="s" :formatter="formatSeconds" />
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
  align-items: flex-end;
  gap: 0.55rem;
}
</style>
