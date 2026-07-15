// https://nuxt.com/docs/api/configuration/nuxt-config
const siteUrl = 'https://frippertripper.davebokil.com'
const siteName = 'Frippertripper'
const title = 'Frippertripper — Free Browser Synth & Tape Echo Looper'
const description =
  'Play a virtual analog synth through a tape-echo delay right in your browser. Build Frippertronics-style ambient loops with oscillator, filter, envelope and a real-time echo/looper — no install, no signup, runs on Web Audio.'
const ogImage = `${siteUrl}/og-image.jpg`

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
      htmlAttrs: { lang: 'en' },
      title,
      titleTemplate: '%s',
      link: [
        { rel: 'canonical', href: siteUrl },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' }
      ],
      meta: [
        { name: 'description', content: description },
        {
          name: 'keywords',
          content:
            'frippertripper, frippertronics, tape echo delay, browser synth, web audio synth, virtual analog synthesizer, ambient looper, delay looper, robert fripp loop, online synthesizer, web synth, music tool, oscillator synth, echo pedal simulator'
        },
        { name: 'author', content: 'Dave Bokil' },
        { name: 'robots', content: 'index, follow' },
        { name: 'theme-color', content: '#17181a' },
        { name: 'color-scheme', content: 'dark' },

        // Open Graph
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: siteUrl },
        { property: 'og:site_name', content: siteName },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:image', content: ogImage },
        { property: 'og:image:type', content: 'image/jpeg' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Frippertripper — a rack-mounted synth and tape echo delay unit' },
        { property: 'og:locale', content: 'en_US' },

        // Twitter
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:url', content: siteUrl },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: ogImage },
        { name: 'twitter:image:alt', content: 'Frippertripper — a rack-mounted synth and tape echo delay unit' }
      ],
      script: [
        {
          src: 'https://www.googletagmanager.com/gtag/js?id=G-8DK9CXHBN1',
          async: true
        },
        {
          innerHTML: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-8DK9CXHBN1');`
        }
      ]
    }
  }
})