export interface NoteDef {
  id: string
  name: string
  midi: number
  freq: number
  isSharp: boolean
  /** computer key that triggers this note, if any */
  qwertyKey?: string
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

// Standard "typing keyboard" DAW layout (Ableton/Bitwig-style):
// bottom row spans one octave from C4, top row continues into the next octave.
const QWERTY_LAYOUT: Record<string, number> = {
  z: 60, // C4
  s: 61,
  x: 62,
  d: 63,
  c: 64,
  v: 65,
  g: 66,
  b: 67,
  h: 68,
  n: 69,
  j: 70,
  m: 71,
  q: 72, // C5
  '2': 73,
  w: 74,
  '3': 75,
  e: 76,
  r: 77,
  '5': 78,
  t: 79,
  '6': 80,
  y: 81,
  '7': 82,
  u: 83,
  i: 84 // C6
}

const KEY_BY_MIDI: Record<number, string> = {}
for (const [key, midi] of Object.entries(QWERTY_LAYOUT)) {
  // prefer the first/bottom-row key already assigned for a given note
  if (!(midi in KEY_BY_MIDI)) KEY_BY_MIDI[midi] = key
}

/** C4 through C6, two octaves plus the top C, matching the QWERTY layout above. */
export function useNoteRange(): NoteDef[] {
  const notes: NoteDef[] = []
  for (let midi = 60; midi <= 84; midi++) {
    const name = NOTE_NAMES[midi % 12]!
    const octave = Math.floor(midi / 12) - 1
    notes.push({
      id: `${name}${octave}`,
      name,
      midi,
      freq: midiToFreq(midi),
      isSharp: name.includes('#'),
      qwertyKey: KEY_BY_MIDI[midi]
    })
  }
  return notes
}

export function useQwertyLayout() {
  return QWERTY_LAYOUT
}
