<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: number
    min: number
    max: number
    label: string
    unit?: string
    log?: boolean
    decimals?: number
    size?: 'sm' | 'md' | 'lg'
    formatter?: (value: number) => string
  }>(),
  {
    unit: '',
    log: false,
    decimals: 2,
    size: 'md',
    formatter: undefined
  }
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

function toFraction(value: number) {
  if (props.log) {
    const lo = Math.log(props.min)
    const hi = Math.log(props.max)
    return (Math.log(value) - lo) / (hi - lo)
  }
  return (value - props.min) / (props.max - props.min)
}

function fromFraction(fraction: number) {
  const clamped = Math.min(1, Math.max(0, fraction))
  if (props.log) {
    const lo = Math.log(props.min)
    const hi = Math.log(props.max)
    return Math.exp(lo + clamped * (hi - lo))
  }
  return props.min + clamped * (props.max - props.min)
}

const fraction = computed(() => Math.min(1, Math.max(0, toFraction(props.modelValue))))
const angle = computed(() => -135 + fraction.value * 270)

const dragging = ref(false)
let startY = 0
let startFraction = 0

function onPointerDown(e: PointerEvent) {
  dragging.value = true
  startY = e.clientY
  startFraction = fraction.value
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  const sensitivity = 220 // px of drag for the full sweep
  const deltaY = startY - e.clientY
  emit('update:modelValue', fromFraction(startFraction + deltaY / sensitivity))
}

function onPointerUp() {
  dragging.value = false
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
}

function onKeydown(e: KeyboardEvent) {
  const step = (props.max - props.min) / 100
  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
    emit('update:modelValue', Math.min(props.max, props.modelValue + step))
    e.preventDefault()
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
    emit('update:modelValue', Math.max(props.min, props.modelValue - step))
    e.preventDefault()
  }
}

const display = computed(() => {
  if (props.formatter) return props.formatter(props.modelValue)
  const v = props.modelValue
  if (v >= 1000) return (v / 1000).toFixed(1) + 'k'
  return v.toFixed(props.decimals)
})

const ticks = Array.from({ length: 11 }, (_, i) => -135 + i * 27)
</script>

<template>
  <div class="knob" :class="size">
    <div
      class="knob-dial"
      role="slider"
      tabindex="0"
      :aria-valuemin="min"
      :aria-valuemax="max"
      :aria-valuenow="modelValue"
      :aria-label="label"
      @pointerdown="onPointerDown"
      @keydown="onKeydown"
    >
      <span v-for="(t, i) in ticks" :key="i" class="tick" :style="{ transform: `rotate(${t}deg)` }" />
      <div class="knob-body">
        <div class="knob-pointer" :style="{ transform: `rotate(${angle}deg)` }" />
      </div>
    </div>
    <div class="knob-readout readout">{{ display }}<span v-if="unit" class="unit">{{ unit }}</span></div>
    <div class="knob-label label">{{ label }}</div>
  </div>
</template>

<style scoped>
.knob {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  user-select: none;
  touch-action: none;
}

.knob-dial {
  position: relative;
  width: 62px;
  height: 62px;
  cursor: grab;
}

.knob.sm .knob-dial { width: 46px; height: 46px; }
.knob.lg .knob-dial { width: 84px; height: 84px; }

.knob-dial:active { cursor: grabbing; }

.knob-dial:focus-visible {
  outline: 2px solid var(--mustard-500);
  outline-offset: 3px;
  border-radius: 50%;
}

.tick {
  position: absolute;
  top: 0;
  left: 50%;
  width: 2px;
  height: 6px;
  background: var(--metal-500);
  transform-origin: 1px 31px;
}

.knob.sm .tick { transform-origin: 1px 23px; height: 4px; }
.knob.lg .tick { transform-origin: 1px 42px; height: 8px; }

.knob-body {
  position: absolute;
  inset: 8px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 28%, var(--metal-500), var(--metal-800) 55%, var(--metal-950) 100%);
  box-shadow:
    0 3px 6px var(--shadow-deep),
    inset 0 1px 1px var(--highlight);
}

.knob-pointer {
  position: absolute;
  top: 6%;
  left: 50%;
  width: 3px;
  height: 38%;
  background: var(--rust-400);
  transform-origin: 50% 100%;
  border-radius: 2px;
  box-shadow: 0 0 3px rgba(198, 122, 69, 0.6);
}

.knob-readout {
  font-size: 0.68rem;
  color: var(--paper);
  letter-spacing: 0.02em;
}
.knob-readout .unit {
  color: var(--paper-dim);
  margin-left: 1px;
  font-size: 0.6rem;
}

.knob-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}
</style>
