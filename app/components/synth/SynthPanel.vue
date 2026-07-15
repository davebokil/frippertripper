<template>
  <Panel title="Rostklang">
    <div class="top-row">
      <VoiceModeSwitch />
      <WaveformSwitch />
      <OctaveSwitch />
      <FilterControls />
      <EnvelopeControls />
    </div>
    <PianoKeyboard />
  </Panel>
</template>

<style scoped>
.top-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: center;
  gap: 2.25rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--metal-900);
}
</style>
