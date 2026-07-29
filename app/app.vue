<script setup lang="ts">
useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'MusicApplication',
        name: 'Frippertripper',
        url: 'https://frippertripper.davebokil.com',
        image: 'https://frippertripper.davebokil.com/og-image.jpg',
        description:
          'A Roland SH-101-style analog synth voice into a tape-echo delay, built for Frippertronics-style looping. Runs entirely in the browser on the Web Audio API.',
        applicationCategory: 'MusicApplication',
        operatingSystem: 'Any (runs in a web browser)',
        browserRequirements: 'Requires JavaScript and the Web Audio API',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD'
        },
        author: {
          '@type': 'Person',
          name: 'Dave Bokil',
          url: 'https://www.davebokil.com/'
        }
      })
    }
  ]
})
</script>

<template>
  <BackgroundVisualizer />
  <div class="rack">
    <main class="units">
      <div class="left-column">
        <header class="title-plate">
          <div class="title-plate-inner">
            <h1>Frippertripper</h1>
            <p class="subtitle label">Synth &amp; Echo Delay Looper</p>
          </div>
        </header>

        <ClientOnly>
          <SynthPanel />
          <template #fallback>
            <p class="loading label">Warming up the tubes&hellip;</p>
          </template>
        </ClientOnly>
      </div>

      <ClientOnly>
        <div class="right-column">
          <EchoPanel />
          <LimiterPanel />
        </div>
      </ClientOnly>
    </main>

    <section class="about">
      <h2 class="label">About Frippertripper</h2>
      <p>
        Frippertripper is a free, browser-based synthesizer and tape-echo delay looper inspired by
        <strong>Frippertronics</strong> &mdash; the tape-loop technique guitarist Robert Fripp built from two
        reel-to-reel recorders to layer ambient, self-accompanying loops. Frippertripper recreates that workflow
        with the Web Audio API: play a Roland SH-101-style analog synth voice through a real-time echo delay and
        shape the result with a built-in limiter, all live in your browser. No installation, plugins or account
        needed.
      </p>
      <ul class="about-features label">
        <li>
          <strong>Synth</strong> &mdash; SH-101-style VCO (saw, pulse w/ PWM, sub-oscillator, noise), self-oscillating
          24dB/oct filter, shared envelope, LFO and bender
        </li>
        <li><strong>Echo delay looper</strong> &mdash; repeat time, feedback and dry/wet volume</li>
        <li><strong>Limiter</strong> &mdash; threshold, ceiling and gain-reduction metering</li>
      </ul>
    </section>

    <footer class="hint label">
      <p class="credit">
        made with &#x2665; by
        <a href="https://www.davebokil.com/" target="_blank" rel="noopener noreferrer">dave bokil</a>
      </p>
    </footer>
  </div>
</template>

<style>
.rack {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
  padding: 2.5rem 1.25rem 3rem;
}

.title-plate {
  background: linear-gradient(160deg, var(--metal-800), var(--metal-950));
  border: 1px solid var(--metal-900);
  border-radius: 4px;
  padding: 0.9rem 2.5rem;
  box-shadow:
    inset 0 1px 0 var(--highlight),
    inset 0 -4px 10px var(--shadow-deep),
    0 6px 16px var(--shadow-soft);
}

.title-plate-inner h1 {
  margin: 0;
  font-size: 1.9rem;
  letter-spacing: 0.32em;
  color: var(--paper);
  text-align: center;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.6);
}

.subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.62rem;
  color: var(--rust-400);
  text-align: center;
}

/* a single column: its width settles to the widest row (the synth panel), and
   every other row - namely echo/limiter - stretches to match that same width
   via the default grid stretch, instead of the viewport's width. Wrapped in
   minmax(0, ...) so the track can still shrink below that preferred width on
   narrow screens instead of overflowing - plain max-content ignores the
   container and never shrinks. */
.units {
  width: 100%;
  max-width: 1500px;
  display: grid;
  grid-template-columns: minmax(0, max-content);
  justify-content: center;
  gap: 1.1rem;
}

.units > * {
  min-width: 0;
}

.left-column {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
  min-width: 0;
}

.right-column {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.loading {
  color: var(--paper-dim);
  font-size: 0.75rem;
}

.about {
  width: 100%;
  max-width: 760px;
  padding: 1.25rem 1.5rem 1.5rem;
  border-top: 1px solid var(--metal-800);
  color: var(--paper-dim);
  text-align: center;
}

.about h2 {
  margin: 0 0 0.75rem;
  font-size: 0.75rem;
  color: var(--rust-400);
}

.about p {
  margin: 0 0 1rem;
  font-size: 0.8rem;
  line-height: 1.6;
}

.about-features {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.6rem;
}

.about-features strong {
  color: var(--paper);
}

@media (min-width: 1198px) {
  .about {
    align-self: center;
  }
}

.hint {
  color: var(--metal-500);
  font-size: 0.62rem;
  text-align: center;
}

.hint p {
  margin: 0.3rem 0 0;
}

.hint p:first-child {
  margin-top: 0;
}

.credit {
  text-transform: none;
  letter-spacing: normal;
}

.credit a {
  color: var(--rust-400);
  text-decoration: none;
}

.credit a:hover {
  text-decoration: underline;
}
</style>
