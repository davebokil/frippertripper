<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    options: { value: string; label: string }[]
    label: string
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { size: 'md' }
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const activeIndex = computed(() => Math.max(0, props.options.findIndex((o) => o.value === props.modelValue)))
const fraction = computed(() => (props.options.length > 1 ? activeIndex.value / (props.options.length - 1) : 0))
const angle = computed(() => -135 + fraction.value * 270)

const dragging = ref(false)
let startY = 0
let startFraction = 0

function indexFromFraction(frac: number) {
  const clamped = Math.min(1, Math.max(0, frac))
  return Math.round(clamped * (props.options.length - 1))
}

function setIndex(index: number) {
  const clamped = Math.min(props.options.length - 1, Math.max(0, index))
  const option = props.options[clamped]
  if (option && option.value !== props.modelValue) emit('update:modelValue', option.value)
}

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
  const sensitivity = 180
  const deltaY = startY - e.clientY
  setIndex(indexFromFraction(startFraction + deltaY / sensitivity))
}

function onPointerUp() {
  dragging.value = false
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
    setIndex(activeIndex.value + 1)
    e.preventDefault()
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
    setIndex(activeIndex.value - 1)
    e.preventDefault()
  }
}

const ticks = computed(() =>
  props.options.map((_, i) => -135 + (props.options.length > 1 ? (i / (props.options.length - 1)) * 270 : 0))
)

const currentLabel = computed(() => props.options[activeIndex.value]?.label ?? '')
</script>

<template>
  <div class="knob-switch" :class="size">
    <div
      class="knob-dial"
      role="slider"
      tabindex="0"
      :aria-valuemin="0"
      :aria-valuemax="options.length - 1"
      :aria-valuenow="activeIndex"
      :aria-label="label"
      @pointerdown="onPointerDown"
      @keydown="onKeydown"
    >
      <span v-for="(t, i) in ticks" :key="i" class="tick" :style="{ transform: `rotate(${t}deg)` }" />
      <div class="knob-body">
        <div class="knob-pointer" :style="{ transform: `rotate(${angle}deg)` }" />
      </div>
    </div>
    <div class="knob-readout readout">{{ currentLabel }}</div>
    <div class="knob-label label">{{ label }}</div>
  </div>
</template>

<style scoped>
.knob-switch {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  user-select: none;
  touch-action: none;
}

.knob-dial {
  position: relative;
  width: 46px;
  height: 46px;
  cursor: grab;
}

.knob-switch.sm .knob-dial { width: 38px; height: 38px; }
.knob-switch.lg .knob-dial { width: 62px; height: 62px; }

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
  height: 4px;
  background: var(--metal-500);
  transform-origin: 1px 23px;
}

.knob-switch.sm .tick { transform-origin: 1px 19px; height: 3px; }
.knob-switch.lg .tick { transform-origin: 1px 31px; height: 6px; }

.knob-body {
  position: absolute;
  inset: 6px;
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
  font-size: 0.62rem;
  color: var(--paper);
  letter-spacing: 0.02em;
}

.knob-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}
</style>
