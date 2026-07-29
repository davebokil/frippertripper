import { midiToFreq, useQwertyLayout } from './useNoteFrequency'

const pressedKeys = ref<Set<string>>(new Set())
let listening = false

export function useComputerKeyboard() {
  const { noteOn, noteOff, primeAudioContext } = useAudioEngine()
  const layout = useQwertyLayout()

  function keyToNoteId(key: string) {
    const midi = layout[key]
    return midi !== undefined ? `qwerty-${midi}` : null
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.repeat) return
    const target = e.target as HTMLElement | null
    if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return

    const key = e.key.toLowerCase()
    const midi = layout[key]
    if (midi === undefined) return

    e.preventDefault()
    const id = `qwerty-${midi}`
    if (pressedKeys.value.has(key)) return
    pressedKeys.value.add(key)
    pressedKeys.value = new Set(pressedKeys.value)
    noteOn(id, midiToFreq(midi))
  }

  function onKeyUp(e: KeyboardEvent) {
    const key = e.key.toLowerCase()
    const midi = layout[key]
    if (midi === undefined) return

    const id = `qwerty-${midi}`
    pressedKeys.value.delete(key)
    pressedKeys.value = new Set(pressedKeys.value)
    noteOff(id)
  }

  function start() {
    if (listening || !import.meta.client) return
    primeAudioContext()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    listening = true
  }

  function stop() {
    if (!listening || !import.meta.client) return
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    listening = false
  }

  return { pressedKeys, keyToNoteId, start, stop }
}
