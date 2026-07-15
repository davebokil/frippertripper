<script setup lang="ts">
import type { Waveform } from '~/composables/useAudioEngine'

const { waveform } = useAudioEngine()

const options = [
  { value: 'sine', label: 'Sine' },
  { value: 'pulse', label: 'Pulse' }
]

function setWaveform(value: string) {
  waveform.value = value as Waveform
}
</script>

<template>
  <ToggleSwitch :model-value="waveform" :options="options" label="Waveform" @update:model-value="setWaveform" />
</template>
