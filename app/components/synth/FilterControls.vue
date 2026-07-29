<script setup lang="ts">
const { filterCutoff, filterResonance, filterEnvAmount, filterLfoOn, filterKeyFollow } = useAudioEngine()

const lfoRoutingOptions = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' }
]

function setLfoOn(value: string) {
  filterLfoOn.value = value === 'on'
}

function formatHz(v: number) {
  return v >= 1000 ? (v / 1000).toFixed(2) + 'k' : Math.round(v).toString()
}

function formatPercent(v: number) {
  return Math.round(v * 100).toString()
}
</script>

<template>
  <div class="control-group">
    <div class="control-group-label label">VCF</div>
    <div class="control-row">
      <Slider compact v-model="filterCutoff" :min="20" :max="20000" log label="Freq" unit="Hz" :formatter="formatHz" />
      <Slider compact v-model="filterResonance" :min="0" :max="1" label="Res" :decimals="2" />
      <Slider compact v-model="filterEnvAmount" :min="-1" :max="1" label="Env" :decimals="2" />
      <div class="fader-pair">
        <Slider compact v-model="filterKeyFollow" :min="0" :max="1" label="Kybd" unit="%" :formatter="formatPercent" />
        <ToggleSwitch
          orientation="vertical"
          :model-value="filterLfoOn ? 'on' : 'off'"
          :options="lfoRoutingOptions"
          @update:model-value="setLfoOn"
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
