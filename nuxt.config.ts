// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/fonts'],
  css: ['~/assets/css/main.css'],
  components: [{ path: '~/components', pathPrefix: false }],
  fonts: {
    families: [
      { name: 'Oswald', provider: 'google', global: true },
      { name: 'Share Tech Mono', provider: 'google', global: true }
    ]
  },
  app: {
    head: {
      title: 'FRIPPERTRIPPER',
      meta: [
        { name: 'description', content: 'A single-oscillator synth into a tape-echo delay, built for Frippertronics-style looping.' }
      ]
    }
  }
})