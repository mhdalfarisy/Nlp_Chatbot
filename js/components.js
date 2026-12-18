// Komponen yang dipakai di beberapa halaman.

const ICONS = {
  chat: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M8 10h8M8 13h5',
  send: 'M4 12l16-8-6 16-3-7z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  file: 'M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M14 3v5h5M9 13h6M9 17h6',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01',
  lock: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2M8 11V7a4 4 0 0 1 8 0v4',
  check: 'M5 12l5 5 9-10',
  close: 'M6 6l12 12M18 6 6 18',
  reset: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  down: 'M6 9l6 6 6-6',
  play: 'M7 5l11 7-11 7z',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
}
export const Icon = {
  props: { name: String },
  setup: () => ({ ICONS }),
  template: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS[name]"/></svg>',
}

/** Kepala halaman. Isi slot tampil di kanan bawah. */
export const Hero = {
  props: { eyebrow: String, title: String, text: String },
  template: `
    <section class="hero">
      <svg aria-hidden="true" viewBox="0 0 600 240" preserveAspectRatio="none"><path d="M0 200C100 130 150 40 320 44S540 80 600 12M20 240C140 180 180 80 330 78S530 120 600 50M80 240C180 200 220 120 340 110S520 160 600 90M140 240C220 210 260 150 350 140S510 180 600 130M200 240C260 220 300 180 360 172S500 200 600 170"/></svg>
      <div class="hero__text"><span class="eyebrow">{{ eyebrow }}</span><h1>{{ title }}</h1><p>{{ text }}</p></div>
      <div v-if="$slots.default" class="hero__side"><slot/></div>
    </section>`,
}

export const percent = (v, digits = 0) => (v * 100).toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + '%'
export const decimal = (v, digits) => v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })
export const duration = (ms) => ms < 1 ? '< 1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${decimal(ms / 1000, 1)} detik`

export const CATEGORY_COLORS = { Produksi: '#5B9BF8', K3: '#F2776B', 'Harga & Pasar': '#E0A800', Regulasi: '#B48CFF', 'Lingkungan-Sosial': '#3FB972', Korporasi: '#4CC3D9' }
