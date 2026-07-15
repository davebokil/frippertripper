<script setup lang="ts">
const { getAnalyser } = useAudioEngine()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx2d: CanvasRenderingContext2D | null = null
let rafId = 0
let freqData: Uint8Array | null = null
let width = 0
let height = 0

interface Blob {
  xRatio: number
  yRatio: number
  bandStart: number // fraction of the spectrum this blob reacts to
  bandEnd: number
  baseRadiusVmin: number
  color: string
  phase: number
  level: number // eased 0-1 band energy
}

const blobs: Blob[] = []

function resize() {
  const canvas = canvasRef.value
  if (!canvas || !ctx2d) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = width * dpr
  canvas.height = height * dpr
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function readCssColor(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '')
  const value = parseInt(clean, 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function setupBlobs() {
  const rust700 = readCssColor('--rust-700', '#6b3419')
  const rust500 = readCssColor('--rust-500', '#ad5c2b')
  const rust400 = readCssColor('--rust-400', '#c67a45')
  const mustard500 = readCssColor('--mustard-500', '#d1a445')

  blobs.push(
    { xRatio: 0.16, yRatio: 0.26, bandStart: 0, bandEnd: 0.1, baseRadiusVmin: 34, color: rust700, phase: 0, level: 0 },
    { xRatio: 0.84, yRatio: 0.18, bandStart: 0.1, bandEnd: 0.32, baseRadiusVmin: 26, color: rust500, phase: 2.1, level: 0 },
    { xRatio: 0.5, yRatio: 0.88, bandStart: 0.32, bandEnd: 0.6, baseRadiusVmin: 30, color: rust400, phase: 4.2, level: 0 },
    { xRatio: 0.86, yRatio: 0.78, bandStart: 0.6, bandEnd: 1, baseRadiusVmin: 18, color: mustard500, phase: 1.4, level: 0 }
  )
}

function bandLevel(data: Uint8Array, startFrac: number, endFrac: number) {
  const start = Math.floor(startFrac * data.length)
  const end = Math.max(start + 1, Math.floor(endFrac * data.length))
  let sum = 0
  for (let i = start; i < end; i++) sum += data[i]!
  return sum / (end - start) / 255
}

function draw(time: number) {
  rafId = requestAnimationFrame(draw)
  if (!ctx2d) return

  ctx2d.clearRect(0, 0, width, height)

  const analyser = getAnalyser()
  const vmin = Math.min(width, height) / 100

  for (const blob of blobs) {
    let target = 0
    if (analyser) {
      if (!freqData || freqData.length !== analyser.frequencyBinCount) {
        freqData = new Uint8Array(analyser.frequencyBinCount)
      }
      analyser.getByteFrequencyData(freqData)
      // a band average is diluted by all the near-silent bins around a single note's
      // harmonics, so a lone voice reads much quieter than the raw level suggests --
      // only echo repeats stacking up ever pushed it high enough to show. A sqrt
      // curve boosts the quiet end so normal playing (not just echo buildup) is visible.
      target = Math.sqrt(bandLevel(freqData, blob.bandStart, blob.bandEnd))
    }

    // asymmetric ballistics: swells quickly with the sound, settles back slowly
    const rate = target > blob.level ? 0.35 : 0.045
    blob.level += (target - blob.level) * rate

    const drift = Math.sin(time / 4200 + blob.phase)
    const bob = Math.cos(time / 5300 + blob.phase)
    const cx = blob.xRatio * width + drift * vmin * 2
    const cy = blob.yRatio * height + bob * vmin * 2

    const intensity = Math.min(1, blob.level * 1.6)
    const radius = (blob.baseRadiusVmin + intensity * blob.baseRadiusVmin * 0.9) * vmin
    const alpha = 0.07 + intensity * 0.26

    const gradient = ctx2d.createRadialGradient(cx, cy, 0, cx, cy, radius)
    gradient.addColorStop(0, hexToRgba(blob.color, alpha))
    gradient.addColorStop(1, hexToRgba(blob.color, 0))

    ctx2d.fillStyle = gradient
    ctx2d.fillRect(0, 0, width, height)
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  ctx2d = canvas.getContext('2d')
  setupBlobs()
  resize()
  window.addEventListener('resize', resize)
  rafId = requestAnimationFrame(draw)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resize)
})
</script>

<template>
  <canvas ref="canvasRef" class="bg-visualizer" aria-hidden="true" />
</template>

<style scoped>
.bg-visualizer {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}
</style>
