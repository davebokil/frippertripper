// @ts-check
// SH-101-style VCO: sawtooth + variable-width pulse (PolyBLEP band-limited), a phase-locked
// sub-oscillator (digital divide-down, same technique the real hardware's sub-osc circuit
// uses), a noise source, the source mixer, and the shared LFO (all 4 waveforms).
//
// Output 0: mixed pre-filter audio. Output 1: raw LFO waveform (-1..1), meant to be connected
// directly into the filter processor's `lfoIn` AudioParam on the main thread.

const LFO_TO_PITCH_SEMITONES = 12 // lfoDepth=1 vibrato swings pitch by up to +/-1 octave
const PWM_ENV_DEPTH = 0.45 // pulseWidth narrows by up to this much as the EG shape rises
const PWM_LFO_DEPTH = 0.45 // pulseWidth swings by up to this much at lfoDepth=1
const MIXER_HEADROOM = 0.5 // scales the summed mixer so all 4 sources at full level don't clip

/** @param {number} t phase in [0,1) @param {number} dt phase increment per sample */
function polyBlep(t, dt) {
  if (t < dt) {
    const x = t / dt
    return x + x - x * x - 1
  } else if (t > 1 - dt) {
    const x = (t - 1) / dt
    return x * x + x + x + 1
  }
  return 0
}

function mulberry32(seed) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

class Sh101VoiceProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'frequency', defaultValue: 220, minValue: 0.01, maxValue: 20000, automationRate: 'a-rate' },
      { name: 'pulseWidth', defaultValue: 0.5, minValue: 0.02, maxValue: 0.98, automationRate: 'a-rate' },
      { name: 'mixSawLevel', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'mixPulseLevel', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'mixSubLevel', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'mixNoiseLevel', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'pwmEnvIn', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'lfoRate', defaultValue: 5, minValue: 0.1, maxValue: 30, automationRate: 'a-rate' },
      { name: 'lfoDepth', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' }
    ]
  }

  constructor() {
    super()
    this.phase = 0
    this.mainWrapCount = 0
    this.lfoPhase = 0
    this.lfoPrevPhase = 0
    this.lfoShValue = 0
    this.rng = mulberry32(0xC0FFEE)

    this.mixSubMode = '-1sq'
    this.pwmSource = 'manual'
    this.lfoWaveform = 'triangle'
    this.lfoToPitchOn = false

    this.port.onmessage = (event) => {
      const msg = event.data
      if (typeof msg.mixSubMode === 'string') this.mixSubMode = msg.mixSubMode
      if (typeof msg.pwmSource === 'string') this.pwmSource = msg.pwmSource
      if (typeof msg.lfoWaveform === 'string') this.lfoWaveform = msg.lfoWaveform
      if (typeof msg.lfoToPitchOn === 'boolean') this.lfoToPitchOn = msg.lfoToPitchOn
    }
  }

  lfoValueForPhase(phase, wrapped) {
    switch (this.lfoWaveform) {
      case 'square':
        return phase < 0.5 ? 1 : -1
      case 'sh':
        if (wrapped) this.lfoShValue = this.rng() * 2 - 1
        return this.lfoShValue
      case 'noise':
        return this.rng() * 2 - 1
      case 'triangle':
      default:
        return phase < 0.5 ? 4 * phase - 1 : 3 - 4 * phase
    }
  }

  subOscValue() {
    const n = this.mainWrapCount
    if (this.mixSubMode === '-2sq') return (Math.floor(n / 2) % 2 === 0) ? 1 : -1
    if (this.mixSubMode === '-2pulse') return (n % 4 === 0) ? 1 : -1
    return (n % 2 === 0) ? 1 : -1 // '-1sq'
  }

  /** @param {Float32Array[][]} inputs @param {Float32Array[][]} outputs @param {Record<string, Float32Array>} params */
  process(inputs, outputs, params) {
    const audioOut = outputs[0]?.[0]
    const lfoOut = outputs[1]?.[0]
    if (!audioOut) return true

    const { frequency, pulseWidth, mixSawLevel, mixPulseLevel, mixSubLevel, mixNoiseLevel, pwmEnvIn, lfoRate, lfoDepth } = params
    const at = (arr, i) => (arr.length > 1 ? arr[i] : arr[0])

    for (let i = 0; i < audioOut.length; i++) {
      // --- LFO (drives its own output, and optionally this oscillator's pitch/PWM) ---
      const lfoDt = at(lfoRate, i) / sampleRate
      const lfoWrapped = this.lfoPhase < this.lfoPrevPhase
      const lfoValue = this.lfoValueForPhase(this.lfoPhase, lfoWrapped)
      if (lfoOut) lfoOut[i] = lfoValue
      this.lfoPrevPhase = this.lfoPhase
      this.lfoPhase += lfoDt
      if (this.lfoPhase >= 1) this.lfoPhase -= 1

      const depth = at(lfoDepth, i)

      // --- VCO pitch (vibrato modulates phase increment, not phase itself - click-free) ---
      const vibratoRatio = this.lfoToPitchOn ? 2 ** ((lfoValue * depth * LFO_TO_PITCH_SEMITONES) / 12) : 1
      const freq = at(frequency, i) * vibratoRatio
      const dt = Math.max(freq, 0) / sampleRate

      // --- PWM source select ---
      let pwMod = 0
      if (this.pwmSource === 'env') pwMod = at(pwmEnvIn, i) * PWM_ENV_DEPTH
      else if (this.pwmSource === 'lfo') pwMod = lfoValue * depth * PWM_LFO_DEPTH
      const pw = Math.min(Math.max(at(pulseWidth, i) + pwMod, 0.02), 0.98)

      // --- sawtooth (PolyBLEP band-limited) ---
      let saw = 2 * this.phase - 1
      saw -= polyBlep(this.phase, dt)

      // --- pulse (PolyBLEP band-limited, variable width) ---
      let pulse = this.phase < pw ? 1 : -1
      pulse += polyBlep(this.phase, dt)
      pulse -= polyBlep((this.phase - pw + 1) % 1, dt)

      // --- sub-oscillator: phase-locked digital divider off the main oscillator's cycles ---
      const sub = this.subOscValue()

      // --- noise ---
      const noise = this.rng() * 2 - 1

      audioOut[i] = MIXER_HEADROOM * (
        at(mixSawLevel, i) * saw +
        at(mixPulseLevel, i) * pulse +
        at(mixSubLevel, i) * sub +
        at(mixNoiseLevel, i) * noise
      )

      // --- advance main VCO phase, detect wrap for the sub-osc divider ---
      this.phase += dt
      if (this.phase >= 1) {
        this.phase -= 1
        this.mainWrapCount = (this.mainWrapCount + 1) % 4
      }
    }

    return true
  }
}

registerProcessor('sh101-voice-processor', Sh101VoiceProcessor)
