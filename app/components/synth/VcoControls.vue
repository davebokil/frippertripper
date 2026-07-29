<script setup lang="ts">
import type { PwmSource } from '~/composables/useAudioEngine'

const { vcoPulseWidth, vcoPwmSource } = useAudioEngine()

const pwmSourceOptions = [
  { value: 'manual', label: 'Man' },
  { value: 'env', label: 'Env' },
  { value: 'lfo', label: 'LFO' }
]

function setPwmSource(value: string) {
  vcoPwmSource.value = value as PwmSource
}

function formatPercent(v: number) {
  return Math.round(v * 100).toString()
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">VCO</div>
    <div class="control-row">
      <VcoRangeSwitch />
      <div class="fader-pair">
        <Slider compact v-model="vcoPulseWidth" :min="0.02" :max="0.98" label="Pulse Width" unit="%" :formatter="formatPercent" />
        <ToggleSwitch
          orientation="vertical"
          :model-value="vcoPwmSource"
          :options="pwmSourceOptions"
          @update:model-value="setPwmSource"
        />
      </div>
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
  gap: 0.5rem;
}

.fader-pair {
  display: flex;
  align-items: flex-end;
  gap: 0.3rem;
}
</style>
