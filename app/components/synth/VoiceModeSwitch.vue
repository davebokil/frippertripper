<script setup lang="ts">
import type { VoiceMode } from '~/composables/useAudioEngine'

const { voiceMode } = useAudioEngine()

const options = [
  { value: 'mono', label: 'Mono' },
  { value: 'poly', label: 'Poly' }
]

function setMode(value: string) {
  voiceMode.value = value as VoiceMode
}
</script>

<template>
  <ToggleSwitch :model-value="voiceMode" :options="options" label="Voice" @update:model-value="setMode" />
</template>
