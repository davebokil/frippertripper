// @ts-check
// SH-101-style VCF: a 4-pole (24dB/oct) self-oscillating lowpass ladder filter.
//
// Uses a one-sample-delayed feedback topology (feedback reads the previous sample's output,
// not the current one) with a tanh soft-clip in the feedback path. This avoids solving an
// implicit "zero-delay-feedback" loop each sample (which requires either an exact closed-form
// per topology or per-sample Newton iteration for the nonlinear case) while still giving a
// bounded, reliably self-oscillating ladder - verified numerically (stable across the full
// 20Hz-18kHz range, no NaN/blowup, self-oscillates right around resonance=1) before writing
// this file. See scratchpad ladder-v2.mjs/ladder-compensation.mjs from the implementation session.

const RESONANCE_MAX = 4.0 // classic Moog "resonance 0-4, self-oscillates near 4" convention
const ENV_TO_CUTOFF_OCTAVES = 6 // bipolar envAmount=1 sweeps cutoff up 6 octaves at full envIn
const LFO_TO_CUTOFF_OCTAVES = 3 // lfoDepth=1 sweeps cutoff +/-3 octaves

class Sh101FilterProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'cutoff', defaultValue: 1000, minValue: 20, maxValue: 20000, automationRate: 'a-rate' },
      { name: 'resonance', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'envAmount', defaultValue: 0, minValue: -1, maxValue: 1, automationRate: 'a-rate' },
      { name: 'envIn', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'lfoDepth', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'lfoIn', defaultValue: 0, minValue: -1, maxValue: 1, automationRate: 'a-rate' }
    ]
  }

  constructor() {
    super()
    this.z1 = this.z2 = this.z3 = this.z4 = 0
    this.prevY4 = 0
    this.filterLfoOn = false
    this.port.onmessage = (event) => {
      if (typeof event.data.filterLfoOn === 'boolean') this.filterLfoOn = event.data.filterLfoOn
    }
  }

  /** @param {Float32Array[][]} inputs @param {Float32Array[][]} outputs @param {Record<string, Float32Array>} params */
  process(inputs, outputs, params) {
    const input = inputs[0]?.[0]
    const output = outputs[0]?.[0]
    if (!input || !output) return true

    const { cutoff, resonance, envAmount, envIn, lfoDepth, lfoIn } = params
    const at = (arr, i) => (arr.length > 1 ? arr[i] : arr[0])

    for (let i = 0; i < output.length; i++) {
      const envOctaves = at(envAmount, i) * at(envIn, i) * ENV_TO_CUTOFF_OCTAVES
      const lfoOctaves = this.filterLfoOn ? at(lfoIn, i) * at(lfoDepth, i) * LFO_TO_CUTOFF_OCTAVES : 0
      const baseCutoff = at(cutoff, i)
      const effectiveCutoff = Math.min(Math.max(baseCutoff * 2 ** (envOctaves + lfoOctaves), 20), sampleRate * 0.48)

      const g = Math.tan(Math.PI * effectiveCutoff / sampleRate)
      const G = g / (1 + g)
      const resonanceGain = at(resonance, i) * RESONANCE_MAX

      const x1 = input[i] - resonanceGain * Math.tanh(this.prevY4)

      const v1 = G * (x1 - this.z1); const y1 = v1 + this.z1; this.z1 = y1 + v1
      const v2 = G * (y1 - this.z2); const y2 = v2 + this.z2; this.z2 = y2 + v2
      const v3 = G * (y2 - this.z3); const y3 = v3 + this.z3; this.z3 = y3 + v3
      const v4 = G * (y3 - this.z4); const y4 = v4 + this.z4; this.z4 = y4 + v4

      this.prevY4 = y4
      output[i] = y4
    }

    return true
  }
}

registerProcessor('sh101-filter-processor', Sh101FilterProcessor)
