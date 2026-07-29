export type VcoRange = '16' | '8' | '4' | '2'
export type PwmSource = 'env' | 'lfo' | 'manual'
export type SubMode = '-1sq' | '-2sq' | '-2pulse'
export type VcaMode = 'env' | 'gate'
export type LfoWaveform = 'triangle' | 'square' | 'sh' | 'noise'
export type ArpMode = 'off' | 'down' | 'updown' | 'up'

// --- shared reactive params (singleton across the whole app) ---

// VCO
const vcoRange = ref<VcoRange>('8')
const vcoTune = ref(0) // cents, -50 to 50
const vcoPulseWidth = ref(0.5) // 0-1 duty cycle
const vcoPwmSource = ref<PwmSource>('manual')

// Source Mixer
const mixSawLevel = ref(0) // 0-1
const mixPulseLevel = ref(0.7) // 0-1
const mixSubLevel = ref(0) // 0-1
const mixNoiseLevel = ref(0) // 0-1
const mixSubMode = ref<SubMode>('-1sq')

// VCF
const filterCutoff = ref(3500) // Hz, 20-20000, log scale
const filterResonance = ref(0.3) // 0-1, fraction of self-oscillation threshold
const filterEnvAmount = ref(0) // -1 to 1, bipolar
const filterLfoOn = ref(false)
const filterKeyFollow = ref(0) // 0-1

// EG - shared by VCF (via filterEnvAmount) and VCA (via vcaMode)
const attack = ref(0.02) // seconds
const decay = ref(0.15) // seconds
const sustain = ref(0.7) // 0-1
const release = ref(0.3) // seconds

// VCA
const vcaMode = ref<VcaMode>('env')

// LFO
const lfoWaveform = ref<LfoWaveform>('triangle')
const lfoRate = ref(5) // Hz, 0.1-30
const lfoDepth = ref(0) // 0-1, shared "LFO MOD" depth
const lfoToPitchOn = ref(false)

// Arpeggiator - own clock, independent of the LFO rate
const arpMode = ref<ArpMode>('off')
const arpOctaves = ref(1) // 1-3
const arpHold = ref(false)
const arpRate = ref(5) // Hz, 0.1-20 - steps per second

// Controller
const benderPosition = ref(0) // -1 to 1, ephemeral/live, spring-returns to 0
const benderVcoSens = ref(2) // semitones
const benderVcfSens = ref(0) // octaves
const portamentoTime = ref(0.15) // seconds, 0-5
const portamentoOn = ref(false)

const echoVolume = ref(0.3) // 0 = dry only, 1 = wet only
const echoTime = ref(0.35) // seconds, 0-4
const echoRepeat = ref(0.4) // 0-1, mapped to feedback

const limiterThreshold = ref(-3) // dBFS, -24 to 0: level where gain reduction begins
const limiterCeiling = ref(0) // dBFS, -24 to 0 ("top" = 0 = unity, no output trim
const limiterReduction = ref(0) // dB, read-only meter of current gain reduction (<= 0)

/** id of the note currently sounding (monophonic - one voice, last-note-priority) */
const activeNoteIds = ref<Set<string>>(new Set())

const MAX_DELAY = 4
const MAX_FEEDBACK = 0.97
const MONO_VOICE_PEAK = 0.7
const KEY_FOLLOW_REFERENCE_FREQ = 261.6256 // C4 - filterKeyFollow=1 tracks pitch 1:1 from here
const RANGE_OCTAVE: Record<VcoRange, number> = { 16: -1, 8: 0, 4: 1, 2: 2 }

interface Voice {
  vco: AudioWorkletNode
  vcf: AudioWorkletNode
  vca: GainNode
}

let ctx: AudioContext | null = null
let ensureContextPromise: Promise<void> | null = null
let monoVoice: Voice | null = null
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

// arpeggiator note pool - kept separate from heldNotes so it never fights the plain
// monophonic last-note-priority behavior while arpMode is 'off'
const arpPhysicallyHeld = new Map<string, number>() // id -> freq, keys currently physically down
const arpLatched = new Map<string, number>() // id -> freq, kept sounding by Hold after physical release
let arpTimerId: ReturnType<typeof setTimeout> | null = null
let arpStepIndex = 0
let arpVoiceSounding = false

export function feedbackFromSlider(value: number): number {
  // ease toward the cap so the top of the slider (near-"infinite") gets finer control
  return MAX_FEEDBACK * (1 - Math.pow(1 - value, 2))
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function randLog(min: number, max: number): number {
  const lo = Math.log(min)
  const hi = Math.log(max)
  return Math.exp(lo + Math.random() * (hi - lo))
}

function randChoice<T>(options: readonly T[]): T {
  return options[Math.floor(Math.random() * options.length)]!
}

function randBool(pTrue = 0.5): boolean {
  return Math.random() < pTrue
}

/** randomizes every synth-panel control (VCO through ENV, LFO, controller sensitivities) -
 * leaves the echo/limiter rack, the live bender position and note state untouched */
function randomizeAll() {
  vcoRange.value = randChoice(['16', '8', '4', '2'] as const)
  vcoTune.value = randRange(-50, 50)
  vcoPulseWidth.value = randRange(0.02, 0.98)
  vcoPwmSource.value = randChoice(['manual', 'env', 'lfo'] as const)

  mixSawLevel.value = randRange(0, 1)
  mixPulseLevel.value = randRange(0, 1)
  mixSubLevel.value = randRange(0, 1)
  mixNoiseLevel.value = randRange(0, 1)
  mixSubMode.value = randChoice(['-1sq', '-2sq', '-2pulse'] as const)

  filterCutoff.value = randLog(80, 12000)
  filterResonance.value = randRange(0, 0.8)
  filterEnvAmount.value = randRange(-1, 1)
  filterLfoOn.value = randBool(0.35)
  filterKeyFollow.value = randRange(0, 1)

  attack.value = randLog(0.001, 3)
  decay.value = randLog(0.02, 3)
  sustain.value = randRange(0, 1)
  release.value = randLog(0.02, 5)

  vcaMode.value = randChoice(['env', 'gate'] as const)

  lfoWaveform.value = randChoice(['triangle', 'square', 'sh', 'noise'] as const)
  lfoRate.value = randLog(0.1, 30)
  lfoDepth.value = randRange(0, 0.6)
  lfoToPitchOn.value = randBool(0.35)

  benderVcoSens.value = randRange(0, 12)
  benderVcfSens.value = randRange(0, 4)
  portamentoTime.value = randLog(0.02, 5)
  portamentoOn.value = randBool(0.3)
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

function pushAllParamsToVoice(voice: Voice) {
  voice.vco.parameters.get('pulseWidth')!.value = vcoPulseWidth.value
  voice.vco.parameters.get('mixSawLevel')!.value = mixSawLevel.value
  voice.vco.parameters.get('mixPulseLevel')!.value = mixPulseLevel.value
  voice.vco.parameters.get('mixSubLevel')!.value = mixSubLevel.value
  voice.vco.parameters.get('mixNoiseLevel')!.value = mixNoiseLevel.value
  voice.vco.parameters.get('lfoRate')!.value = lfoRate.value
  voice.vco.parameters.get('lfoDepth')!.value = lfoDepth.value
  voice.vco.port.postMessage({
    mixSubMode: mixSubMode.value,
    pwmSource: vcoPwmSource.value,
    lfoWaveform: lfoWaveform.value,
    lfoToPitchOn: lfoToPitchOn.value
  })

  voice.vcf.parameters.get('resonance')!.value = filterResonance.value
  voice.vcf.parameters.get('envAmount')!.value = filterEnvAmount.value
  voice.vcf.parameters.get('lfoDepth')!.value = lfoDepth.value
  voice.vcf.port.postMessage({ filterLfoOn: filterLfoOn.value })
}

async function createVoice(): Promise<Voice> {
  const vco = new AudioWorkletNode(ctx!, 'sh101-voice-processor', {
    numberOfOutputs: 2,
    outputChannelCount: [1, 1]
  })
  const vcf = new AudioWorkletNode(ctx!, 'sh101-filter-processor')
  const vca = ctx!.createGain()
  vca.gain.value = 0

  vco.connect(vcf, 0)
  vco.connect(vcf.parameters.get('lfoIn')!, 1)
  vcf.connect(vca)
  vca.connect(voiceBus!)

  const voice: Voice = { vco, vcf, vca }
  pushAllParamsToVoice(voice)
  return voice
}

function ensureContext(): Promise<void> {
  if (ensureContextPromise) return ensureContextPromise

  ensureContextPromise = (async () => {
    if (ctx) return
    ctx = new AudioContext()

    await ctx.audioWorklet.addModule('/worklets/sh101-voice-processor.js')
    await ctx.audioWorklet.addModule('/worklets/sh101-filter-processor.js')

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

    monoVoice = await createVoice()
  })()

  return ensureContextPromise
}

/** fire-and-forget context warm-up, called on first user interaction to avoid audible delay on the first note */
function primeAudioContext() {
  void ensureContext()
}

function computeVcoFrequency(freq: number): number {
  const rangeMultiplier = Math.pow(2, RANGE_OCTAVE[vcoRange.value])
  const tuneMultiplier = Math.pow(2, vcoTune.value / 1200)
  const benderMultiplier = Math.pow(2, (benderPosition.value * benderVcoSens.value) / 12)
  return freq * rangeMultiplier * tuneMultiplier * benderMultiplier
}

function computeCutoffBase(freq: number): number {
  const keyFollowMultiplier = Math.pow(freq / KEY_FOLLOW_REFERENCE_FREQ, filterKeyFollow.value)
  const benderMultiplier = Math.pow(2, benderPosition.value * benderVcfSens.value)
  return filterCutoff.value * keyFollowMultiplier * benderMultiplier
}

/** retargets pitch + filter cutoff-base for a new note, respecting portamento */
function glideVoice(voice: Voice, freq: number) {
  if (!ctx) return
  const now = ctx.currentTime

  const freqParam = voice.vco.parameters.get('frequency')!
  const freqTarget = computeVcoFrequency(freq)
  freqParam.cancelScheduledValues(now)
  freqParam.setValueAtTime(freqParam.value, now)
  if (portamentoOn.value) {
    freqParam.exponentialRampToValueAtTime(Math.max(freqTarget, 0.01), now + Math.max(portamentoTime.value, 0.001))
  } else {
    freqParam.setValueAtTime(freqTarget, now)
  }

  const cutoffParam = voice.vcf.parameters.get('cutoff')!
  const cutoffTarget = computeCutoffBase(freq)
  cutoffParam.cancelScheduledValues(now)
  cutoffParam.setValueAtTime(cutoffParam.value, now)
  if (portamentoOn.value) {
    cutoffParam.exponentialRampToValueAtTime(Math.max(cutoffTarget, 20), now + Math.max(portamentoTime.value, 0.001))
  } else {
    cutoffParam.setValueAtTime(cutoffTarget, now)
  }
}

/** live (fast, non-portamento) retune of the currently-held note - used for bender/tune/range/key-follow tweaks */
function retuneHeldVoiceLive() {
  if (!ctx || !monoVoice || heldNotes.length === 0) return
  const now = ctx.currentTime
  const freq = heldNotes[heldNotes.length - 1]!.freq
  monoVoice.vco.parameters.get('frequency')!.setTargetAtTime(computeVcoFrequency(freq), now, 0.01)
  monoVoice.vcf.parameters.get('cutoff')!.setTargetAtTime(computeCutoffBase(freq), now, 0.01)
}

function scheduleAdsrShape(param: AudioParam, peak: number, now: number) {
  param.cancelScheduledValues(now)
  param.setValueAtTime(param.value, now)
  param.linearRampToValueAtTime(peak, now + Math.max(attack.value, 0.001))
  param.linearRampToValueAtTime(peak * sustain.value, now + attack.value + Math.max(decay.value, 0.001))
}

function scheduleAdsrRelease(param: AudioParam, now: number) {
  param.cancelScheduledValues(now)
  param.setValueAtTime(param.value, now)
  param.linearRampToValueAtTime(0, now + Math.max(release.value, 0.001))
}

function attackVoice(voice: Voice, freq: number) {
  if (!ctx) return
  const now = ctx.currentTime
  glideVoice(voice, freq)

  scheduleAdsrShape(voice.vcf.parameters.get('envIn')!, 1, now)
  scheduleAdsrShape(voice.vco.parameters.get('pwmEnvIn')!, 1, now)

  if (vcaMode.value === 'env') {
    scheduleAdsrShape(voice.vca.gain, MONO_VOICE_PEAK, now)
  } else {
    voice.vca.gain.cancelScheduledValues(now)
    voice.vca.gain.setValueAtTime(MONO_VOICE_PEAK, now)
  }
}

function releaseVoice(voice: Voice) {
  if (!ctx) return
  const now = ctx.currentTime
  scheduleAdsrRelease(voice.vcf.parameters.get('envIn')!, now)
  scheduleAdsrRelease(voice.vco.parameters.get('pwmEnvIn')!, now)

  if (vcaMode.value === 'env') {
    scheduleAdsrRelease(voice.vca.gain, now)
  } else {
    voice.vca.gain.cancelScheduledValues(now)
    voice.vca.gain.setValueAtTime(0, now)
  }
}

function monoNoteOn(id: string, freq: number) {
  heldNotes = heldNotes.filter((n) => n.id !== id)
  heldNotes.push({ id, freq })
  activeNoteIds.value = new Set([id])
  attackVoice(monoVoice!, freq)
}

function monoNoteOff(id: string) {
  heldNotes = heldNotes.filter((n) => n.id !== id)
  if (heldNotes.length === 0) {
    activeNoteIds.value = new Set()
    releaseVoice(monoVoice!)
  } else {
    const top = heldNotes[heldNotes.length - 1]!
    activeNoteIds.value = new Set([top.id])
    attackVoice(monoVoice!, top.freq)
  }
}

function arpPoolEntries(): { id: string; freq: number }[] {
  const merged = new Map<string, number>()
  for (const [id, freq] of arpLatched) merged.set(id, freq)
  for (const [id, freq] of arpPhysicallyHeld) merged.set(id, freq)
  return [...merged.entries()].map(([id, freq]) => ({ id, freq }))
}

function buildArpSequence(): { id: string; freq: number }[] {
  const notes = arpPoolEntries().sort((a, b) => a.freq - b.freq)
  if (notes.length === 0) return []

  const withOctaves: { id: string; freq: number }[] = []
  for (let o = 0; o < arpOctaves.value; o++) {
    for (const n of notes) withOctaves.push({ id: n.id, freq: n.freq * Math.pow(2, o) })
  }

  if (arpMode.value === 'down') return withOctaves.slice().reverse()
  if (arpMode.value === 'updown') {
    if (withOctaves.length === 1) return withOctaves
    return [...withOctaves, ...withOctaves.slice(1, -1).reverse()]
  }
  return withOctaves // 'up'
}

function stopArpClock() {
  if (arpTimerId !== null) {
    clearTimeout(arpTimerId)
    arpTimerId = null
  }
}

function silenceArpVoice() {
  if (arpVoiceSounding && monoVoice) {
    releaseVoice(monoVoice)
    activeNoteIds.value = new Set()
  }
  arpVoiceSounding = false
}

function arpTick() {
  const sequence = buildArpSequence()
  if (sequence.length === 0) {
    silenceArpVoice()
    stopArpClock()
    return
  }

  arpStepIndex = (arpStepIndex + 1) % sequence.length
  const step = sequence[arpStepIndex]!
  if (monoVoice) {
    attackVoice(monoVoice, step.freq)
    activeNoteIds.value = new Set([step.id])
    arpVoiceSounding = true
  }

  const beatMs = 1000 / Math.max(arpRate.value, 0.1)
  arpTimerId = setTimeout(arpTick, beatMs)
}

function startArpIfNeeded() {
  if (arpTimerId === null && arpMode.value !== 'off') {
    arpStepIndex = -1
    arpTick()
  }
}

function stopArp() {
  stopArpClock()
  silenceArpVoice()
  arpPhysicallyHeld.clear()
  arpLatched.clear()
}

watch(arpHold, (hold) => {
  if (!hold) arpLatched.clear()
})

watch(arpMode, (mode, prevMode) => {
  if (mode === 'off') {
    stopArp()
  } else if (prevMode === 'off' && heldNotes.length > 0) {
    // switching into an arp mode - don't leave a plain sustained note ringing underneath it
    heldNotes = []
    activeNoteIds.value = new Set()
    if (monoVoice) releaseVoice(monoVoice)
  }
})

async function noteOn(id: string, freq: number) {
  await ensureContext()
  if (ctx?.state === 'suspended') await ctx.resume()
  if (arpMode.value !== 'off') {
    arpPhysicallyHeld.set(id, freq)
    startArpIfNeeded()
  } else {
    monoNoteOn(id, freq)
  }
}

function noteOff(id: string) {
  if (!ctx || !monoVoice) return
  if (arpMode.value !== 'off') {
    if (arpHold.value) {
      const freq = arpPhysicallyHeld.get(id)
      if (freq !== undefined) arpLatched.set(id, freq)
    } else {
      arpLatched.delete(id)
    }
    arpPhysicallyHeld.delete(id)
  } else {
    monoNoteOff(id)
  }
}

function getAnalyser(): AnalyserNode | null {
  return analyser
}

watch([vcoRange, vcoTune, benderPosition, benderVcoSens, benderVcfSens, filterCutoff, filterKeyFollow], retuneHeldVoiceLive)

watch(vcoPulseWidth, (value) => {
  if (ctx && monoVoice) monoVoice.vco.parameters.get('pulseWidth')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(vcoPwmSource, (value) => {
  monoVoice?.vco.port.postMessage({ pwmSource: value })
})

watch(mixSawLevel, (value) => {
  if (ctx && monoVoice) monoVoice.vco.parameters.get('mixSawLevel')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(mixPulseLevel, (value) => {
  if (ctx && monoVoice) monoVoice.vco.parameters.get('mixPulseLevel')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(mixSubLevel, (value) => {
  if (ctx && monoVoice) monoVoice.vco.parameters.get('mixSubLevel')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(mixNoiseLevel, (value) => {
  if (ctx && monoVoice) monoVoice.vco.parameters.get('mixNoiseLevel')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(mixSubMode, (value) => {
  monoVoice?.vco.port.postMessage({ mixSubMode: value })
})

watch(filterResonance, (value) => {
  if (ctx && monoVoice) monoVoice.vcf.parameters.get('resonance')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(filterEnvAmount, (value) => {
  if (ctx && monoVoice) monoVoice.vcf.parameters.get('envAmount')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(filterLfoOn, (value) => {
  monoVoice?.vcf.port.postMessage({ filterLfoOn: value })
})

watch(lfoRate, (value) => {
  if (!ctx || !monoVoice) return
  monoVoice.vco.parameters.get('lfoRate')!.setTargetAtTime(value, ctx.currentTime, 0.01)
})

watch(lfoDepth, (value) => {
  if (!ctx || !monoVoice) return
  const now = ctx.currentTime
  monoVoice.vco.parameters.get('lfoDepth')!.setTargetAtTime(value, now, 0.01)
  monoVoice.vcf.parameters.get('lfoDepth')!.setTargetAtTime(value, now, 0.01)
})

watch(lfoWaveform, (value) => {
  monoVoice?.vco.port.postMessage({ lfoWaveform: value })
})

watch(lfoToPitchOn, (value) => {
  monoVoice?.vco.port.postMessage({ lfoToPitchOn: value })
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
    vcoRange,
    vcoTune,
    vcoPulseWidth,
    vcoPwmSource,
    mixSawLevel,
    mixPulseLevel,
    mixSubLevel,
    mixNoiseLevel,
    mixSubMode,
    filterCutoff,
    filterResonance,
    filterEnvAmount,
    filterLfoOn,
    filterKeyFollow,
    attack,
    decay,
    sustain,
    release,
    vcaMode,
    lfoWaveform,
    lfoRate,
    lfoDepth,
    lfoToPitchOn,
    arpMode,
    arpOctaves,
    arpHold,
    arpRate,
    benderPosition,
    benderVcoSens,
    benderVcfSens,
    portamentoTime,
    portamentoOn,
    echoVolume,
    echoTime,
    echoRepeat,
    limiterThreshold,
    limiterCeiling,
    limiterReduction,
    activeNoteIds,
    noteOn,
    noteOff,
    getAnalyser,
    primeAudioContext,
    randomizeAll
  }
}
