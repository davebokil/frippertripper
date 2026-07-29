<script setup lang="ts">
import type { VcoRange } from '~/composables/useAudioEngine'

const { vcoRange } = useAudioEngine()

const options = [
  { value: '16', label: "16'" },
  { value: '8', label: "8'" },
  { value: '4', label: "4'" },
  { value: '2', label: "2'" }
]

function setRange(value: string) {
  vcoRange.value = value as VcoRange
}
</script>

<template>
  <KnobSwitch :model-value="vcoRange" :options="options" label="Range" size="sm" @update:model-value="setRange" />
</template>
