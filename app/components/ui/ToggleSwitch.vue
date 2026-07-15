<script setup lang="ts">
const props = defineProps<{
  modelValue: string
  options: { value: string; label: string }[]
  label?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const activeIndex = computed(() => Math.max(0, props.options.findIndex((o) => o.value === props.modelValue)))
</script>

<template>
  <div class="toggle-unit">
    <div class="toggle-track" :style="{ '--count': options.length }">
      <div class="toggle-highlight" :style="{ transform: `translateX(${activeIndex * 100}%)` }" />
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

.toggle-option {
  position: relative;
  z-index: 1;
  background: transparent;
  border: none;
  color: var(--paper-dim);
  font-size: 0.65rem;
  padding: 0.45rem 0.9rem;
  cursor: pointer;
  transition: color 0.14s ease;
}

.toggle-option.active {
  color: var(--ink);
  font-weight: 600;
}

.toggle-label {
  font-size: 0.6rem;
  color: var(--paper-dim);
}
</style>
