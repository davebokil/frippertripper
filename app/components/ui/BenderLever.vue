<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: number
    label?: string
    compact?: boolean
  }>(),
  { label: '', compact: false }
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const track = ref<HTMLElement | null>(null)
const dragging = ref(false)
let springFrame: number | null = null

const fraction = computed(() => Math.min(1, Math.max(-1, props.modelValue)))

function valueFromEvent(e: PointerEvent) {
  if (!track.value) return props.modelValue
  const rect = track.value.getBoundingClientRect()
  const mid = rect.top + rect.height / 2
  const frac = (mid - e.clientY) / (rect.height / 2)
  return Math.min(1, Math.max(-1, frac))
}

function cancelSpring() {
  if (springFrame !== null) {
    cancelAnimationFrame(springFrame)
    springFrame = null
  }
}

function springToCenter() {
  cancelSpring()
  const step = () => {
    const next = props.modelValue * 0.72
    if (Math.abs(next) < 0.005) {
      emit('update:modelValue', 0)
      springFrame = null
      return
    }
    emit('update:modelValue', next)
    springFrame = requestAnimationFrame(step)
  }
  springFrame = requestAnimationFrame(step)
}

function onPointerDown(e: PointerEvent) {
  cancelSpring()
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
  springToCenter()
}

function onKeydown(e: KeyboardEvent) {
  cancelSpring()
  const step = 0.15
  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
    emit('update:modelValue', Math.min(1, props.modelValue + step))
    e.preventDefault()
    springToCenter()
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
    emit('update:modelValue', Math.max(-1, props.modelValue - step))
    e.preventDefault()
    springToCenter()
  }
}

onUnmounted(cancelSpring)
</script>

<template>
  <div class="bender-unit" :class="{ compact }">
    <div
      ref="track"
      class="bender-track"
      role="slider"
      tabindex="0"
      :aria-valuemin="-1"
      :aria-valuemax="1"
      :aria-valuenow="modelValue"
      :aria-label="label"
      @pointerdown="onPointerDown"
      @keydown="onKeydown"
    >
      <div class="bender-groove" />
      <div class="bender-center-mark" />
      <div class="bender-handle" :style="{ top: 50 - fraction * 50 + '%' }" />
    </div>
    <div v-if="label" class="bender-label label">{{ label }}</div>
  </div>
</template>

<style scoped>
.bender-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  user-select: none;
  touch-action: none;
}

.bender-track {
  position: relative;
  width: 34px;
  height: 150px;
  cursor: pointer;
}

.compact .bender-track {
  width: 24px;
  height: 100px;
}

.compact .bender-handle {
  width: 20px;
  height: 11px;
}

.bender-track:focus-visible {
  outline: 2px solid var(--mustard-500);
  outline-offset: 3px;
}

.bender-groove {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 6px;
  transform: translateX(-50%);
  border-radius: 3px;
  background: var(--metal-950);
  box-shadow: inset 0 1px 3px var(--shadow-deep);
}

.bender-center-mark {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 18px;
  height: 2px;
  transform: translate(-50%, -50%);
  background: var(--rust-400);
  opacity: 0.7;
}

.bender-handle {
  position: absolute;
  left: 50%;
  width: 28px;
  height: 14px;
  transform: translate(-50%, -50%);
  border-radius: 3px;
  background: linear-gradient(160deg, var(--metal-500), var(--metal-800));
  box-shadow:
    0 2px 4px var(--shadow-deep),
    inset 0 1px 1px var(--highlight);
  border: 1px solid var(--metal-950);
  transition: top 0.05s linear;
}

.bender-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}
</style>
