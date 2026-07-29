<script setup lang="ts">
import { feedbackFromSlider } from '~/composables/useAudioEngine'

const { echoVolume, echoTime, echoRepeat } = useAudioEngine()

function formatSeconds(v: number) {
  return v.toFixed(2)
}

function formatPercent(v: number) {
  return Math.round(v * 100).toString()
}

function formatRepeat(v: number) {
  if (v >= 0.99) return '∞'
  const feedback = feedbackFromSlider(v)
  const repeats = Math.round(1 / (1 - feedback))
  return repeats.toString()
}
</script>

<template>
  <Panel title="Spätfolgen MK 1" compact>
    <div class="echo-row">
      <Slider
        compact
        v-model="echoRepeat"
        :min="0"
        :max="1"
        label="Repeat"
        start-label="1"
        end-label="∞"
        :formatter="formatRepeat"
      />

      <Knob
        v-model="echoTime"
        :min="0"
        :max="4"
        size="sm"
        label="Time"
        unit="s"
        :formatter="formatSeconds"
      />

      <Slider
        compact
        v-model="echoVolume"
        :min="0"
        :max="1"
        orientation="horizontal"
        label="Volume (Dry / Wet)"
        start-label="Dry"
        end-label="Wet"
        unit="%"
        :formatter="formatPercent"
      />
    </div>
  </Panel>
</template>

<style scoped>
.echo-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  flex-wrap: wrap;
  padding: 0.25rem 0;
}
</style>
