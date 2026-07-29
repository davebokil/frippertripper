<script setup lang="ts">
import type { VcaMode } from '~/composables/useAudioEngine'

const { vcaMode } = useAudioEngine()

const options = [
  { value: 'env', label: 'Env' },
  { value: 'gate', label: 'Gate' }
]

function setMode(value: string) {
  vcaMode.value = value as VcaMode
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">VCA</div>
    <div class="control-row">
      <ToggleSwitch orientation="vertical" :model-value="vcaMode" :options="options" @update:model-value="setMode" />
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
}
</style>
