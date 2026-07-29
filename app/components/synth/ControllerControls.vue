<script setup lang="ts">
const { benderPosition, benderVcoSens, benderVcfSens, portamentoTime, portamentoOn } = useAudioEngine()

const portamentoOptions = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' }
]

function setPortamentoOn(value: string) {
  portamentoOn.value = value === 'on'
}

function formatSeconds(v: number) {
  return v.toFixed(2)
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">Controller</div>
    <div class="control-row">
      <Slider compact v-model="benderVcoSens" :min="0" :max="12" label="Bend&rarr;VCO" unit="st" :decimals="1" />
      <Slider compact v-model="benderVcfSens" :min="0" :max="4" label="Bend&rarr;VCF" unit="oct" :decimals="1" />
      <div class="fader-pair">
        <Slider compact v-model="portamentoTime" :min="0.001" :max="5" log label="Portamento" unit="s" :formatter="formatSeconds" />
        <ToggleSwitch
          orientation="vertical"
          :model-value="portamentoOn ? 'on' : 'off'"
          :options="portamentoOptions"
          @update:model-value="setPortamentoOn"
        />
      </div>
      <BenderLever compact v-model="benderPosition" label="Bender" />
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
