export type Waveform = 'sine' | 'pulse'
export type VoiceMode = 'mono' | 'poly'

// --- shared reactive params (singleton across the whole app) ---
const waveform = ref<Waveform>('sine')
const voiceMode = ref<VoiceMode>('mono')
const filterCutoff = ref(3500) // Hz, 20-20000, log scale
const filterResonance = ref(0.7) // Q, 0.1-20
const attack = ref(0.02) // seconds
const decay = ref(0.15) // seconds
const sustain = ref(0.7) // 0-1
const release = ref(0.3) // seconds

const octave = ref(0) // integer, -2 to 2

const echoVolume = ref(0.3) // 0 = dry only, 1 = wet only
const echoTime = ref(0.35) // seconds, 0-4
const echoRepeat = ref(0.4) // 0-1, mapped to feedback

const limiterThreshold = ref(-3) // dBFS, -24 to 0: level where gain reduction begins
const limiterCeiling = ref(0) // dBFS, -24 to 0 ("top" = 0 = unity, no output trim
const limiterReduction = ref(0) // dB, read-only meter of current gain reduction (<= 0)

/** ids of notes currently sounding (one in mono, up to POLY_VOICES in poly) */
const activeNoteIds = ref<Set<string>>(new Set())

const MAX_DELAY = 4
const MAX_FEEDBACK = 0.97
const MONO_VOICE_PEAK = 0.7
const POLY_VOICE_PEAK = 0.35 // lower per-voice level since chords sum several voices
const POLY_VOICES = 6

interface Voice {
  osc: OscillatorNode
  filter: BiquadFilterNode
  gain: GainNode
}

interface PolyVoice extends Voice {
  noteId: string | null
  freq: number
  triggeredAt: number
}

let ctx: AudioContext | null = null
let monoVoice: Voice | null = null
let polyVoices: PolyVoice[] = []
let voiceBus: GainNode | null = null
let dryGain: GainNode | null = null
let wetGain: GainNode | null = null
let delayNode: DelayNode | null = null
let feedbackGain: GainNode | null = null
let masterGain: GainNode | null = null
let compressor: DynamicsCompressorNode | null = null
let ceilingGain: GainNode | null = null
let analyser: AnalyserNode | null = null

// last-note-priority stack for the monophonic voice
let heldNotes: { id: string; freq: number }[] = []
// remembers which mode a still-sounding note was triggered under, so flipping
// Mono/Poly mid-note doesn't strand a voice that never gets its note-off
const noteVoiceMode = new Map<string, VoiceMode>()

export function feedbackFromSlider(value: number): number {
  // ease toward the cap so the top of the slider (near-"infinite") gets finer control
  return MAX_FEEDBACK * (1 - Math.pow(1 - value, 2))
}

function dryWetGains(mix: number): [number, number] {
  const angle = mix * (Math.PI / 2)
  return [Math.cos(angle), Math.sin(angle)]
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
}

function startMeterLoop() {
  function tick() {
    if (compressor) limiterReduction.value = compressor.reduction
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function createVoice(): Voice {
  const osc = ctx!.createOscillator()
  osc.type = waveform.value === 'pulse' ? 'square' : 'sine'
  osc.frequency.value = 220

  const filter = ctx!.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = filterCutoff.value
  filter.Q.value = filterResonance.value

  const gain = ctx!.createGain()
  gain.gain.value = 0

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(voiceBus!)
  osc.start()

  return { osc, filter, gain }
}

function allVoices(): Voice[] {
  return monoVoice ? [monoVoice, ...polyVoices] : []
}

function ensureContext() {
  if (ctx) return
  ctx = new AudioContext()

  voiceBus = ctx.createGain()
  voiceBus.gain.value = 1

  dryGain = ctx.createGain()
  wetGain = ctx.createGain()
  const [d, w] = dryWetGains(echoVolume.value)
  dryGain.gain.value = d
  wetGain.gain.value = w

  delayNode = ctx.createDelay(MAX_DELAY)
  delayNode.delayTime.value = echoTime.value

  feedbackGain = ctx.createGain()
  feedbackGain.gain.value = feedbackFromSlider(echoRepeat.value)

  masterGain = ctx.createGain()
  masterGain.gain.value = 0.85

  // output-stage limiter: sits after the dry+echo mix (masterGain), not before it,
  // so it's limiting the full signal including echo repeats, and hard-limits at the
  // ceiling stage rather than gently compressing normal playing.
  compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = limiterThreshold.value
  compressor.knee.value = 0
  compressor.ratio.value = 20
  compressor.attack.value = 0.001
  compressor.release.value = 0.25

  ceilingGain = ctx.createGain()
  ceilingGain.gain.value = dbToGain(limiterCeiling.value)

  // tapped off the final output stage (post-limiter) for the background visualizer,
  // in parallel so it never affects the audible signal path
  analyser = ctx.createAnalyser()
  analyser.fftSize = 512
  analyser.smoothingTimeConstant = 0.82

  // dry path
  voiceBus.connect(dryGain)
  dryGain.connect(masterGain)

  // wet (echo) path, with feedback loop
  voiceBus.connect(delayNode)
  delayNode.connect(feedbackGain)
  feedbackGain.connect(delayNode)
  delayNode.connect(wetGain)
  wetGain.connect(masterGain)

  // limiter comes after the dry/echo mix, last in the chain before output
  masterGain.connect(compressor)
  compressor.connect(ceilingGain)
  ceilingGain.connect(ctx.destination)
  ceilingGain.connect(analyser)

  startMeterLoop()

  monoVoice = createVoice()
  for (let i = 0; i < POLY_VOICES; i++) {
    polyVoices.push({ ...createVoice(), noteId: null, freq: 0, triggeredAt: 0 })
  }
}

function shiftedFreq(freq: number) {
  return freq * Math.pow(2, octave.value)
}

function attackVoice(voice: Voice, freq: number, peak: number, resetFromZero = false) {
  if (!ctx) return
  const now = ctx.currentTime
  voice.osc.frequency.setValueAtTime(shiftedFreq(freq), now)
  voice.gain.gain.cancelScheduledValues(now)
  // poly voices can be reused before their previous release ramp has finished (a "free"
  // voice slot, or one stolen from an active note) — if we started the ramp from
  // whatever gain the voice still has, a long attack could sound instant on a voice
  // that was already loud. Mono legato deliberately keeps continuing from the current
  // level instead, so this only applies when the caller asks for it.
  voice.gain.gain.setValueAtTime(resetFromZero ? 0 : voice.gain.gain.value, now)
  voice.gain.gain.linearRampToValueAtTime(peak, now + Math.max(attack.value, 0.001))
  voice.gain.gain.linearRampToValueAtTime(peak * sustain.value, now + attack.value + Math.max(decay.value, 0.001))
}

function glideVoice(voice: Voice, freq: number) {
  if (!ctx) return
  voice.osc.frequency.setValueAtTime(shiftedFreq(freq), ctx.currentTime)
}

function releaseVoice(voice: Voice) {
  if (!ctx) return
  const now = ctx.currentTime
  voice.gain.gain.cancelScheduledValues(now)
  voice.gain.gain.setValueAtTime(voice.gain.gain.value, now)
  voice.gain.gain.linearRampToValueAtTime(0, now + Math.max(release.value, 0.001))
}

function monoNoteOn(id: string, freq: number) {
  heldNotes = heldNotes.filter((n) => n.id !== id)
  heldNotes.push({ id, freq })
  activeNoteIds.value = new Set([id])
  attackVoice(monoVoice!, freq, MONO_VOICE_PEAK)
}

function monoNoteOff(id: string) {
  heldNotes = heldNotes.filter((n) => n.id !== id)
  if (heldNotes.length === 0) {
    activeNoteIds.value = new Set()
    releaseVoice(monoVoice!)
  } else {
    const top = heldNotes[heldNotes.length - 1]!
    activeNoteIds.value = new Set([top.id])
    attackVoice(monoVoice!, top.freq, MONO_VOICE_PEAK)
  }
}

function syncPolyActiveIds() {
  activeNoteIds.value = new Set(
    polyVoices.filter((v) => v.noteId !== null).map((v) => v.noteId!)
  )
}

function polyNoteOn(id: string, freq: number) {
  let voice = polyVoices.find((v) => v.noteId === id) ?? polyVoices.find((v) => v.noteId === null)
  if (!voice) {
    // no free voice: steal whichever one has been sounding the longest
    voice = polyVoices.reduce((oldest, v) => (v.triggeredAt < oldest.triggeredAt ? v : oldest), polyVoices[0]!)
  }

  voice.noteId = id
  voice.freq = freq
  voice.triggeredAt = ctx!.currentTime
  attackVoice(voice, freq, POLY_VOICE_PEAK, true)
  syncPolyActiveIds()
}

function polyNoteOff(id: string) {
  const voice = polyVoices.find((v) => v.noteId === id)
  if (voice) {
    releaseVoice(voice)
    voice.noteId = null
  }
  syncPolyActiveIds()
}

function noteOn(id: string, freq: number) {
  ensureContext()
  if (ctx?.state === 'suspended') ctx.resume()

  const mode = voiceMode.value
  noteVoiceMode.set(id, mode)
  if (mode === 'poly') {
    polyNoteOn(id, freq)
  } else {
    monoNoteOn(id, freq)
  }
}

function getAnalyser(): AnalyserNode | null {
  return analyser
}

function noteOff(id: string) {
  const mode = noteVoiceMode.get(id) ?? voiceMode.value
  noteVoiceMode.delete(id)
  if (mode === 'poly') {
    polyNoteOff(id)
  } else {
    monoNoteOff(id)
  }
}

watch(octave, () => {
  if (!ctx) return
  if (heldNotes.length > 0) glideVoice(monoVoice!, heldNotes[heldNotes.length - 1]!.freq)
  for (const v of polyVoices) {
    if (v.noteId !== null) glideVoice(v, v.freq)
  }
})

watch(waveform, (value) => {
  for (const v of allVoices()) v.osc.type = value === 'pulse' ? 'square' : 'sine'
})

watch(filterCutoff, (value) => {
  if (!ctx) return
  for (const v of allVoices()) v.filter.frequency.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(filterResonance, (value) => {
  if (!ctx) return
  for (const v of allVoices()) v.filter.Q.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(echoVolume, (value) => {
  if (dryGain && wetGain && ctx) {
    const [d, w] = dryWetGains(value)
    dryGain.gain.setTargetAtTime(d, ctx.currentTime, 0.02)
    wetGain.gain.setTargetAtTime(w, ctx.currentTime, 0.02)
  }
})

watch(echoTime, (value) => {
  if (delayNode && ctx) delayNode.delayTime.setTargetAtTime(value, ctx.currentTime, 0.05)
})

watch(echoRepeat, (value) => {
  if (feedbackGain && ctx) feedbackGain.gain.setTargetAtTime(feedbackFromSlider(value), ctx.currentTime, 0.05)
})

watch(limiterThreshold, (value) => {
  if (compressor && ctx) compressor.threshold.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(limiterCeiling, (value) => {
  if (ceilingGain && ctx) ceilingGain.gain.setTargetAtTime(dbToGain(value), ctx.currentTime, 0.02)
})

export function useAudioEngine() {
  return {
    waveform,
    voiceMode,
    octave,
    filterCutoff,
    filterResonance,
    attack,
    decay,
    sustain,
    release,
    echoVolume,
    echoTime,
    echoRepeat,
    limiterThreshold,
    limiterCeiling,
    limiterReduction,
    activeNoteIds,
    noteOn,
    noteOff,
    getAnalyser
  }
}
