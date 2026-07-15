<script setup lang="ts">
import { useNoteRange } from '~/composables/useNoteFrequency'

const { noteOn, noteOff, activeNoteIds } = useAudioEngine()
const { pressedKeys, start, stop } = useComputerKeyboard()

const notes = useNoteRange()
const whiteNotes = computed(() => notes.filter((n) => !n.isSharp))
const WHITE_KEY_WIDTH = 40
const BLACK_KEY_WIDTH = 26

const whiteIndexByMidi = new Map<number, number>()
whiteNotes.value.forEach((n, i) => whiteIndexByMidi.set(n.midi, i))

const blackNotes = computed(() =>
  notes
    .filter((n) => n.isSharp)
    .map((n) => {
      const precedingWhiteIndex = whiteIndexByMidi.get(n.midi - 1) ?? 0
      const left = (precedingWhiteIndex + 1) * WHITE_KEY_WIDTH - BLACK_KEY_WIDTH / 2
      return { ...n, left }
    })
)

function handleDown(note: (typeof notes)[number]) {
  noteOn(note.id, note.freq)
}

function handleUp(note: (typeof notes)[number]) {
  noteOff(note.id)
}

function isActive(note: (typeof notes)[number]) {
  if (activeNoteIds.value.has(note.id)) return true
  return note.qwertyKey !== undefined && pressedKeys.value.has(note.qwertyKey)
}

onMounted(start)
onUnmounted(stop)
</script>

<template>
  <div class="keyboard-wrap">
    <div class="keyboard" :style="{ width: whiteNotes.length * WHITE_KEY_WIDTH + 'px' }">
      <button
        v-for="note in whiteNotes"
        :key="note.id"
        type="button"
        class="key white"
        :class="{ active: isActive(note) }"
        :style="{ width: WHITE_KEY_WIDTH + 'px' }"
        @pointerdown="handleDown(note)"
        @pointerup="handleUp(note)"
        @pointerleave="handleUp(note)"
      >
        <span v-if="note.qwertyKey" class="key-hint">{{ note.qwertyKey.toUpperCase() }}</span>
        <span class="key-name">{{ note.id }}</span>
      </button>

      <button
        v-for="note in blackNotes"
        :key="note.id"
        type="button"
        class="key black"
        :class="{ active: isActive(note) }"
        :style="{ left: note.left + 'px', width: BLACK_KEY_WIDTH + 'px' }"
        @pointerdown="handleDown(note)"
        @pointerup="handleUp(note)"
        @pointerleave="handleUp(note)"
      >
        <span v-if="note.qwertyKey" class="key-hint">{{ note.qwertyKey.toUpperCase() }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.keyboard-wrap {
  display: flex;
  justify-content: center;
  overflow-x: auto;
  padding: 0.25rem 0 0.5rem;
}

.keyboard {
  position: relative;
  height: 130px;
  touch-action: none;
}

.key {
  position: relative;
  cursor: pointer;
  border: 1px solid var(--metal-950);
  padding: 0;
  touch-action: none;
}

.key.white {
  height: 130px;
  background: linear-gradient(180deg, var(--paper) 0%, var(--paper-dim) 100%);
  border-radius: 0 0 4px 4px;
  display: inline-flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
  padding-bottom: 3px;
  box-shadow: 0 2px 3px var(--shadow-soft);
}

.key.white.active {
  background: linear-gradient(180deg, var(--rust-400) 0%, var(--rust-600) 100%);
}

.key.black {
  position: absolute;
  top: 0;
  height: 82px;
  z-index: 2;
  background: linear-gradient(180deg, var(--metal-700) 0%, var(--metal-950) 100%);
  border-radius: 0 0 3px 3px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 2px;
  box-shadow: 0 3px 4px var(--shadow-deep);
}

.key.black.active {
  background: linear-gradient(180deg, var(--rust-500) 0%, var(--rust-800) 100%);
}

.key-hint {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--ink);
  opacity: 0.55;
}

.key.black .key-hint {
  color: var(--paper);
  opacity: 0.7;
}

.key-name {
  display: none;
}
</style>
