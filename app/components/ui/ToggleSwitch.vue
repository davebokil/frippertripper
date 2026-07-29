<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    options: { value: string; label: string }[]
    label?: string
    orientation?: 'horizontal' | 'vertical'
  }>(),
  { orientation: 'horizontal' }
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const activeIndex = computed(() => Math.max(0, props.options.findIndex((o) => o.value === props.modelValue)))

const highlightStyle = computed(() =>
  props.orientation === 'vertical'
    ? { transform: `translateY(${activeIndex.value * 100}%)` }
    : { transform: `translateX(${activeIndex.value * 100}%)` }
)
</script>

<template>
  <div class="toggle-unit" :class="orientation">
    <div class="toggle-track" :class="orientation" :style="{ '--count': options.length }">
      <div class="toggle-highlight" :style="highlightStyle" />
      <button
        v-for="opt in options"
        :key="opt.value"
        type="button"
        class="toggle-option label"
        :class="{ active: opt.value === modelValue }"
        @click="emit('update:modelValue', opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>
    <div v-if="label" class="toggle-label label">{{ label }}</div>
  </div>
</template>

<style scoped>
.toggle-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.toggle-track {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--count), 1fr);
  background: var(--metal-950);
  border-radius: 4px;
  padding: 3px;
  box-shadow: inset 0 1px 4px var(--shadow-deep);
  border: 1px solid var(--metal-900);
}

.toggle-track.vertical {
  grid-template-columns: 1fr;
  grid-template-rows: repeat(var(--count), 1fr);
  height: 76px;
  width: 26px;
}

.toggle-highlight {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--count));
  background: linear-gradient(160deg, var(--rust-500), var(--rust-700));
  border-radius: 3px;
  box-shadow: 0 1px 2px var(--shadow-deep), inset 0 1px 1px rgba(255, 255, 255, 0.15);
  transition: transform 0.14s ease;
}

.toggle-track.vertical .toggle-highlight {
  width: auto;
  right: 3px;
  height: calc((100% - 6px) / var(--count));
}

.toggle-option {
  position: relative;
  z-index: 1;
  background: transparent;
  border: none;
  color: var(--paper-dim);
  font-size: 0.42rem;
  padding: 0.16rem 0.22rem;
  cursor: pointer;
  transition: color 0.14s ease;
}

.toggle-track.vertical .toggle-option {
  padding: 0.22rem 0.1rem;
  letter-spacing: normal;
  font-size: 0.38rem;
}

.toggle-option.active {
  color: var(--ink);
  font-weight: 600;
}

.toggle-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}

.toggle-unit.vertical .toggle-label {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}
</style>
