<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    /** keeps the LED lit and the button visually engaged, for toggle-style buttons like Hold */
    active?: boolean
  }>(),
  { active: false }
)

const emit = defineEmits<{ trigger: [] }>()

const lit = ref(false)
let litTimeout: ReturnType<typeof setTimeout> | null = null

function onClick() {
  emit('trigger')
  lit.value = true
  if (litTimeout) clearTimeout(litTimeout)
  litTimeout = setTimeout(() => {
    lit.value = false
  }, 260)
}

onUnmounted(() => {
  if (litTimeout) clearTimeout(litTimeout)
})
</script>

<template>
  <div class="panel-button-unit">
    <span class="led" :class="{ lit: lit || active }" />
    <button type="button" class="panel-button label" :class="{ active }" @click="onClick">{{ label }}</button>
  </div>
</template>

<style scoped>
.panel-button-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
}

.led {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--signal-red);
  box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.5);
  transition:
    background 0.08s ease,
    box-shadow 0.08s ease;
}

.led.lit {
  background: var(--signal-green-lit);
  box-shadow: 0 0 6px 1px rgba(126, 224, 138, 0.8);
}

.panel-button {
  font-size: 0.62rem;
  color: var(--paper-dim);
  background: linear-gradient(160deg, var(--metal-600), var(--metal-800));
  border: 1px solid var(--metal-900);
  border-radius: 3px;
  padding: 0.5rem 0.85rem;
  cursor: pointer;
  box-shadow:
    0 2px 3px var(--shadow-deep),
    inset 0 1px 0 var(--highlight);
  transition:
    transform 0.05s ease,
    box-shadow 0.05s ease;
}

.panel-button:hover {
  color: var(--paper);
}

.panel-button.active {
  color: var(--ink);
  font-weight: 600;
  background: linear-gradient(160deg, var(--rust-500), var(--rust-700));
}

.panel-button:active {
  transform: translateY(1px);
  box-shadow: inset 0 1px 3px var(--shadow-deep);
}

.panel-button:focus-visible {
  outline: 2px solid var(--mustard-500);
  outline-offset: 2px;
}
</style>
