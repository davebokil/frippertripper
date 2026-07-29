<script setup lang="ts">
const { vcoTune, randomizeAll, arpHold, arpMode } = useAudioEngine()

function formatCents(v: number) {
  return (v > 0 ? '+' : '') + Math.round(v).toString()
}

// below this width the top control strip wraps onto a second line; folding the
// Controller section into that strip (next to ENV) fills the wrapped row instead
// of leaving it stranded alone above a near-empty lower row
const COMPACT_BREAKPOINT = '(max-width: 989px)'
const isCompactLayout = ref(false)
let mql: MediaQueryList | null = null
function syncCompactLayout(e: MediaQueryListEvent | MediaQueryList) {
  isCompactLayout.value = e.matches
}
onMounted(() => {
  mql = window.matchMedia(COMPACT_BREAKPOINT)
  syncCompactLayout(mql)
  mql.addEventListener('change', syncCompactLayout)
})
onUnmounted(() => mql?.removeEventListener('change', syncCompactLayout))
</script>

<template>
  <Panel title="Rostklang">
    <div class="top-strip">
      <div class="control-group tune-group">
        <div class="control-group-label label">Tune</div>
        <Knob v-model="vcoTune" :min="-50" :max="50" size="sm" label="Tune" unit="&cent;" :formatter="formatCents" />
      </div>
      <LfoControls />
      <VcoControls />
      <SourceMixerControls />
      <FilterControls />
      <VcaControls />
      <EnvelopeControls />
      <ArpControls />
      <ControllerControls v-if="isCompactLayout" />
    </div>

    <div class="lower-row">
      <ControllerControls v-if="!isCompactLayout" />
      <div class="hold-random-stack">
        <PanelButton label="Hold" :active="arpHold" :style="{ opacity: arpMode === 'off' ? 0.55 : 1 }" @trigger="arpHold = !arpHold" />
        <PanelButton label="Random" @trigger="randomizeAll" />
      </div>
      <PianoKeyboard />
    </div>
  </Panel>
</template>

<style scoped>
.top-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  row-gap: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--metal-900);
}

.top-strip > :deep(.control-group) {
  padding: 0 0.5rem;
  border-right: 1px solid var(--metal-900);
  flex: 0 0 auto;
}

.top-strip > :deep(.control-group):last-child {
  border-right: none;
}

.tune-group {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  align-items: center;
}

.control-group-label {
  font-size: 0.62rem;
  color: var(--mustard-500);
}

.lower-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-end;
  justify-content: center;
  gap: 1.5rem;
}

.lower-row > :deep(.keyboard-wrap) {
  flex: 1 1 auto;
  min-width: 0;
  justify-content: flex-start;
}

.hold-random-stack {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  align-items: center;
}

@media (min-width: 720px) {
  .lower-row {
    justify-content: flex-start;
  }
}
</style>
