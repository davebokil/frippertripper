<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: number
    min: number
    max: number
    label: string
    unit?: string
    orientation?: 'vertical' | 'horizontal'
    /** label for the min-value end (bottom of a vertical fader, left of a horizontal one) */
    startLabel?: string
    /** label for the max-value end (top of a vertical fader, right of a horizontal one) */
    endLabel?: string
    formatter?: (value: number) => string
    compact?: boolean
  }>(),
  {
    unit: '',
    orientation: 'vertical',
    startLabel: '',
    endLabel: '',
    formatter: undefined,
    compact: false
  }
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const track = ref<HTMLElement | null>(null)
const dragging = ref(false)

const fraction = computed(() => Math.min(1, Math.max(0, (props.modelValue - props.min) / (props.max - props.min))))

// physical DOM order runs top-to-bottom for a vertical fader (max end first) and
// left-to-right for a horizontal one (min end first), so the labels land on the right side visually.
const leadingLabel = computed(() => (props.orientation === 'vertical' ? props.endLabel : props.startLabel))
const trailingLabel = computed(() => (props.orientation === 'vertical' ? props.startLabel : props.endLabel))

function valueFromEvent(e: PointerEvent) {
  if (!track.value) return props.modelValue
  const rect = track.value.getBoundingClientRect()
  let frac: number
  if (props.orientation === 'vertical') {
    frac = 1 - (e.clientY - rect.top) / rect.height
  } else {
    frac = (e.clientX - rect.left) / rect.width
  }
  frac = Math.min(1, Math.max(0, frac))
  return props.min + frac * (props.max - props.min)
}

function onPointerDown(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  emit('update:modelValue', valueFromEvent(e))
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  emit('update:modelValue', valueFromEvent(e))
}

function onPointerUp() {
  dragging.value = false
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
}

function onKeydown(e: KeyboardEvent) {
  const step = (props.max - props.min) / 100
  const increaseKeys = props.orientation === 'vertical' ? ['ArrowUp', 'ArrowRight'] : ['ArrowRight', 'ArrowUp']
  const decreaseKeys = props.orientation === 'vertical' ? ['ArrowDown', 'ArrowLeft'] : ['ArrowLeft', 'ArrowDown']
  if (increaseKeys.includes(e.key)) {
    emit('update:modelValue', Math.min(props.max, props.modelValue + step))
    e.preventDefault()
  } else if (decreaseKeys.includes(e.key)) {
    emit('update:modelValue', Math.max(props.min, props.modelValue - step))
    e.preventDefault()
  }
}

const display = computed(() => (props.formatter ? props.formatter(props.modelValue) : props.modelValue.toFixed(2)))
</script>

<template>
  <div class="slider-unit" :class="[orientation, { compact }]">
    <div class="slider-row">
      <div v-if="leadingLabel" class="edge-label label">{{ leadingLabel }}</div>
      <div
        ref="track"
        class="slider-track"
        role="slider"
        tabindex="0"
        :aria-valuemin="min"
        :aria-valuemax="max"
        :aria-valuenow="modelValue"
        :aria-label="label"
        @pointerdown="onPointerDown"
        @keydown="onKeydown"
      >
        <div class="slider-groove" />
        <div
          class="slider-fill"
          :style="orientation === 'vertical' ? { height: fraction * 100 + '%' } : { width: fraction * 100 + '%' }"
        />
        <div
          class="slider-handle"
          :style="orientation === 'vertical' ? { bottom: fraction * 100 + '%' } : { left: fraction * 100 + '%' }"
        />
      </div>
      <div v-if="trailingLabel" class="edge-label label">{{ trailingLabel }}</div>
    </div>
    <div class="slider-readout readout">{{ display }}<span v-if="unit" class="unit">{{ unit }}</span></div>
    <div class="slider-label label">{{ label }}</div>
  </div>
</template>

<style scoped>
.slider-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  user-select: none;
  touch-action: none;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.vertical .slider-row {
  flex-direction: column;
}

.horizontal .slider-row {
  flex-direction: row;
}

.slider-track {
  position: relative;
  cursor: pointer;
}

.vertical .slider-track {
  width: 34px;
  height: 150px;
}

.horizontal .slider-track {
  width: 150px;
  height: 34px;
}

.vertical.compact .slider-track {
  width: 18px;
  height: 76px;
}

.horizontal.compact .slider-track {
  width: 84px;
  height: 18px;
}

.compact.slider-unit {
  gap: 0.4rem;
}

.slider-track:focus-visible {
  outline: 2px solid var(--mustard-500);
  outline-offset: 3px;
}

.slider-groove {
  position: absolute;
  border-radius: 3px;
  background: var(--metal-950);
  box-shadow: inset 0 1px 3px var(--shadow-deep);
}

.vertical .slider-groove { left: 50%; top: 0; bottom: 0; width: 6px; transform: translateX(-50%); }
.horizontal .slider-groove { top: 50%; left: 0; right: 0; height: 6px; transform: translateY(-50%); }

.slider-fill {
  position: absolute;
  background: linear-gradient(var(--rust-600), var(--rust-500));
  border-radius: 3px;
}

.vertical .slider-fill { left: 50%; bottom: 0; width: 6px; transform: translateX(-50%); }
.horizontal .slider-fill { top: 50%; left: 0; height: 6px; transform: translateY(-50%); }

.slider-handle {
  position: absolute;
  border-radius: 3px;
  background: linear-gradient(160deg, var(--metal-500), var(--metal-800));
  box-shadow: 0 2px 4px var(--shadow-deep), inset 0 1px 1px var(--highlight);
  border: 1px solid var(--metal-950);
}

.vertical .slider-handle {
  left: 50%;
  width: 28px;
  height: 14px;
  transform: translate(-50%, 50%);
}

.horizontal .slider-handle {
  top: 50%;
  width: 14px;
  height: 28px;
  transform: translate(-50%, -50%);
}

.vertical.compact .slider-handle {
  width: 16px;
  height: 9px;
}

.horizontal.compact .slider-handle {
  width: 9px;
  height: 16px;
}

.edge-label {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: var(--paper-dim);
  text-align: center;
  text-transform: none;
  letter-spacing: normal;
}

.slider-readout {
  font-size: 0.68rem;
}
.slider-readout .unit {
  color: var(--paper-dim);
  margin-left: 1px;
  font-size: 0.6rem;
}

.slider-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}

.compact .slider-readout {
  font-size: 0.58rem;
}

.compact .slider-label {
  font-size: 0.54rem;
}
</style>
