<script setup lang="ts">
import type { SubMode } from '~/composables/useAudioEngine'

const { mixSawLevel, mixPulseLevel, mixSubLevel, mixNoiseLevel, mixSubMode } = useAudioEngine()

const subModeOptions = [
  { value: '-1sq', label: '-1 Sq' },
  { value: '-2sq', label: '-2 Sq' },
  { value: '-2pulse', label: '-2 Pls' }
]

function setSubMode(value: string) {
  mixSubMode.value = value as SubMode
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Source Mixer</div>
    <div class="control-row">
      <Slider compact v-model="mixPulseLevel" :min="0" :max="1" label="Pulse" :decimals="2" />
      <Slider compact v-model="mixSawLevel" :min="0" :max="1" label="Saw" :decimals="2" />
      <div class="fader-pair">
        <Slider compact v-model="mixSubLevel" :min="0" :max="1" label="Sub Osc" :decimals="2" />
        <ToggleSwitch orientation="vertical" :model-value="mixSubMode" :options="subModeOptions" @update:model-value="setSubMode" />
      </div>
      <Slider compact v-model="mixNoiseLevel" :min="0" :max="1" label="Noise" :decimals="2" />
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
