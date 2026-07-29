<script setup lang="ts">
import type { ArpMode } from '~/composables/useAudioEngine'

const { arpMode, arpOctaves, arpRate } = useAudioEngine()

const modeOptions = [
  { value: 'off', label: 'Off' },
  { value: 'down', label: 'Down' },
  { value: 'updown', label: 'Up&Dn' },
  { value: 'up', label: 'Up' }
]

const octaveOptions = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' }
]

function setMode(value: string) {
  arpMode.value = value as ArpMode
}

function setOctaves(value: string) {
  arpOctaves.value = Number(value)
}

function formatHz(v: number) {
  return v.toFixed(v < 1 ? 2 : 1)
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Arp</div>
    <div class="control-row">
      <Knob v-model="arpRate" :min="0.1" :max="20" log size="sm" label="Tempo" unit="Hz" :formatter="formatHz" />
      <KnobSwitch :model-value="arpMode" :options="modeOptions" label="Mode" size="sm" @update:model-value="setMode" />
      <KnobSwitch
        :model-value="String(arpOctaves)"
        :options="octaveOptions"
        label="Octaves"
        size="sm"
        @update:model-value="setOctaves"
      />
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
</style>
