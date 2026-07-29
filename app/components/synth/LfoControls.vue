<script setup lang="ts">
import type { LfoWaveform } from '~/composables/useAudioEngine'

const { lfoWaveform, lfoRate, lfoDepth, lfoToPitchOn } = useAudioEngine()

const waveformOptions = [
  { value: 'triangle', label: 'Tri' },
  { value: 'square', label: 'Sqr' },
  { value: 'sh', label: 'S&H' },
  { value: 'noise', label: 'Noise' }
]

const routingOptions = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' }
]

function setWaveform(value: string) {
  lfoWaveform.value = value as LfoWaveform
}

function setPitchRouting(value: string) {
  lfoToPitchOn.value = value === 'on'
}

function formatHz(v: number) {
  return v.toFixed(v < 1 ? 2 : 1)
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Modulator</div>
    <div class="control-row">
      <Slider compact v-model="lfoRate" :min="0.1" :max="30" log label="Rate" unit="Hz" :formatter="formatHz" />
      <KnobSwitch :model-value="lfoWaveform" :options="waveformOptions" label="Wave Form" size="sm" @update:model-value="setWaveform" />
      <div class="fader-pair">
        <Slider compact v-model="lfoDepth" :min="0" :max="1" label="Depth" :decimals="2" />
        <ToggleSwitch
          orientation="vertical"
          :model-value="lfoToPitchOn ? 'on' : 'off'"
          :options="routingOptions"
          label="To VCO"
          @update:model-value="setPitchRouting"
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
