<script setup lang="ts">
const { octave } = useAudioEngine()

const options = [
  { value: '-2', label: '-2' },
  { value: '-1', label: '-1' },
  { value: '0', label: '0' },
  { value: '1', label: '+1' },
  { value: '2', label: '+2' }
]

function setOctave(value: string) {
  octave.value = Number(value)
}
</script>

<template>
  <ToggleSwitch :model-value="String(octave)" :options="options" label="Octave" @update:model-value="setOctave" />
</template>
