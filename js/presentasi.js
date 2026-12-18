// Mode presentasi: slide layar penuh yang mengikuti urutan bab laporan.
// Angka dan teks diambil dari halaman lain, jadi slide selalu sama dengan isi website.

import { computed, nextTick, onBeforeUnmount, onMounted, ref } from '../vendor/vue.js'
import { ANSWERS, CATEGORIES, CONFUSION, F1, LIMITS, NEXT, QA_ERRORS, RANGES, SUMMARY_SAMPLE, TERM_ERRORS } from './analisis.js'
import * as arsi from './arsitektur.js'
import { Icon, decimal, percent } from './components.js'
import { CLASSIFY, GLOSSARY_RESULT, QA, SUMMARY, TRANSLATIONS } from './data.js'
import * as home from './home.js'
import * as metode from './metode.js'
import { DOMAIN_REFS, METHOD_REFS } from './pustaka.js'
import { TOOLS } from './router.js'
import * as teori from './teori.js'
import { SITE, SITE_NOTE } from './uji-website.js'

// Urutan slide. [kunci, bab, judul]. MAIN dibawakan dalam 10 menit, BACKUP dibuka saat tanya jawab.
const MAIN = [
  ['sampul', 'UAS Natural Language Processing', 'Judul'],
  ['latar', 'Latar belakang', 'Informasi tambang datang cepat dan dari banyak arah'],
  ['rumusan', 'Rumusan masalah', 'Lima pertanyaan penelitian'],
  ['rancangan', 'Metode', 'Empat eksperimen dan pembandingnya'],
  ['e1', 'Hasil · RQ1 klasifikasi', 'Embedding paling tinggi dengan empat contoh per kategori'],
  ['e2', 'Hasil · RQ2 ringkasan', 'bert2bert sedikit lebih tinggi dari kalimat pertama'],
  ['e3', 'Hasil · RQ3 tanya jawab PDF', 'Mencari bagian relevan dulu: lebih cepat dan cenderung lebih tepat'],
  ['e4', 'Hasil · RQ4 glosarium', '29 istilah menggandakan ketepatan terjemahan'],
  ['tahap', 'Sistem · RQ5 chatbot', 'Dari pertanyaan sampai jawaban'],
  ['demo', 'Sistem · Demo', 'Mari coba langsung'],
  ['batas', 'Keterbatasan', 'Yang perlu diingat saat membaca hasil ini'],
  ['simpulan', 'Kesimpulan', 'Jawaban untuk rumusan masalah'],
  ['terima', 'Penutup', 'Terima kasih'],
]
const BACKUP = [
  ['cadangan', 'Cadangan', 'Slide cadangan untuk tanya jawab'],
  ['bab1', 'Bab I', 'Pendahuluan'], ['jurnal', 'Pendahuluan · Penelitian terdahulu', 'Jurnal yang mendasari penelitian ini'],
  ['temuan', 'Pendahuluan · Temuan utama', 'Apa yang didapat dari pengujian?'], ['tujuan', 'Pendahuluan · Tujuan penelitian', 'Apa yang ingin dicapai?'],
  ['manfaat', 'Pendahuluan · Manfaat penelitian', 'Siapa yang terbantu?'],
  ['bab2', 'Bab II', 'Teori NLP'], ['alurTeori', 'Teori · Gambaran besar', 'Empat langkah dari teks ke jawaban'],
  ['token', 'Teori · Langkah 1 tokenisasi', 'Kalimat dipecah menjadi token'], ['embedding', 'Teori · Langkah 2 embedding', 'Makna diubah menjadi 384 angka'],
  ['peta', 'Teori · Gambar embedding', 'Berita setopik cenderung berkumpul'], ['attention', 'Teori · Langkah 3 Transformer', 'Attention membuat tiap kata melihat kata lain'],
  ['ukuranModel', 'Teori · Transformer di website', 'Ukuran model yang dipakai'], ['klasifikasi', 'Teori · Langkah 4 klasifikasi', 'Empat cara menentukan kategori berita'],
  ['retriever', 'Teori · Langkah 4 tanya jawab', 'Cari dulu, baru baca'], ['reader', 'Teori · Langkah 4 tanya jawab', 'Reader menebak awal dan akhir jawaban'],
  ['rag', 'Teori · Pembanding', 'Apa bedanya dengan chatbot RAG generatif?'], ['ringkasTerjemah', 'Teori · Langkah 4 ringkasan dan terjemahan', 'Memilih kalimat inti dan memakai glosarium'],
  ['istilah', 'Teori · Kamus istilah', 'Istilah yang sering muncul'],
  ['bab3', 'Bab III', 'Data & Metode'], ['alurMetode', 'Metode · Alur penelitian', 'Lima langkah penelitian'],
  ['korpus', 'Data · MineBrief-Bench', '48 berita, enam kategori'], ['pendukung', 'Data · Data pendukung', 'Untuk ringkasan, istilah, dan tanya jawab'],
  ['pengaturan', 'Metode · Pengaturan model', 'Pengaturan tiap metode'], ['rumus', 'Metode · Rumus metrik', 'Cara menghitung tiap skor, dengan angka penelitian ini'],
  ['bab4', 'Bab IV', 'Rincian Hasil Uji'], ['e1Detail', 'Hasil · Eksperimen 1 klasifikasi', 'F1 tiap kategori dan confusion matrix'],
  ['e3Salah', 'Hasil · Eksperimen 3 analisis kesalahan', 'Enam soal yang dinilai salah'], ['e4Salah', 'Hasil · Eksperimen 4 analisis kesalahan', 'Istilah yang masih gagal walaupun ada glosarium'],
  ['rentang', 'Hasil · Ketelitian hasil', 'Seberapa yakin kita dengan angka ini?'], ['versiWeb', 'Hasil · Versi website', 'Model dikecilkan agar bisa jalan di browser'],
  ['saran', 'Saran', 'Langkah penelitian berikutnya'],
  ['bab5', 'Bab V', 'Chatbot & Arsitektur'], ['chatbot', 'Website · Halaman Chatbot', 'Tanya berita atau laporan PDF dengan kalimat biasa'],
  ['contohTanya', 'Website · Contoh nyata', 'Tanya jawab: jawaban beserta kalimat sumbernya'], ['contohTerjemah', 'Website · Contoh nyata', 'Perintah berantai: ringkas lalu terjemahkan'],
  ['router', 'Arsitektur · Router intent', 'Router memilih alat sesuai perintah'], ['model', 'Arsitektur · Model di browser', 'Model yang dipakai di website'],
  ['pustaka1', 'Sumber rujukan (1 dari 2)', 'Daftar pustaka'], ['pustaka2', 'Sumber rujukan (2 dari 2)', 'Daftar pustaka'],
]
const SLIDES = [...MAIN, ...BACKUP].map(([key, chapter, title], n) => ({ key, chapter, title, n }))
const indexOf = (key) => SLIDES.findIndex((s) => s.key === key)

const DIVIDERS = {
  bab1: ['01', 'Pendahuluan', 'Penelitian terdahulu, temuan utama, tujuan, dan manfaat.'],
  bab2: ['02', 'Teori NLP', 'Token, embedding, Transformer, lalu cara kerja klasifikasi, tanya jawab, ringkasan, dan terjemahan. Angka contohnya keluaran asli model website.'],
  bab3: ['03', 'Data & Metode', 'MineBrief-Bench: 48 berita berlabel, data pendukung, pengaturan model, dan rumus metrik.'],
  bab4: ['04', 'Rincian Hasil Uji', 'F1 tiap kategori, pemeriksaan jawaban yang salah, ketelitian hasil, versi website, dan saran.'],
  bab5: ['05', 'Chatbot & Arsitektur', 'Contoh jawaban nyata dari chatbot, router, dan model yang dipakai di browser.'],
}
// Kartu di slide cadangan. [slide tujuan, judul, isi]
const TOPICS = [
  ...Object.entries(DIVIDERS).map(([key, d]) => [key, d[1], d[2]]),
  ['pustaka1', 'Daftar pustaka', 'Jurnal, makalah model, serta sumber berita dan data perusahaan.'],
]
// Kelompok di menu pilihan slide.
const GROUPS = [
  ['Presentasi 10 menit', 0],
  ['Cadangan', MAIN.length],
  ...TOPICS.map((t) => ['Cadangan · ' + t[1], indexOf(t[0])]),
].map(([label, from], i, all) => ({ label, slides: SLIDES.slice(from, all[i + 1]?.[1]) }))

const bar = (name, value, text) => ({ name, value, text })
const BARS = {
  e1: CLASSIFY.map((c) => bar(c.name, c.f1, decimal(c.f1, 3))),
  e2: SUMMARY.map((s) => bar(s.name, s.rl, decimal(s.rl, 3))),
  e3: QA.map((q) => bar(q.name, q.answer, percent(q.answer, 1))),
  e4: GLOSSARY_RESULT.map((g) => bar(g.name, g.right / g.total, percent(g.right / g.total, 1))),
}
const PAPER_LINKS = (() => {
  const all = [...DOMAIN_REFS, ...METHOD_REFS, ...home.SOURCES]
  const half = Math.ceil(all.length / 2)
  return [all.slice(0, half), all.slice(half)]
})()
const ROUTER_EXAMPLE = ['ringkas', 'terjemah'].map((k) => TOOLS[k])

export const SlideShow = {
  components: { Icon },
  emits: ['close'],
  setup(_, { emit }) {
    const at = ref(0)
    const scale = ref(1)
    const root = ref(null)
    const full = ref(false)
    const slide = computed(() => SLIDES[at.value])
    const label = computed(() => at.value < MAIN.length ? `${at.value + 1} / ${MAIN.length}` : `Cadangan ${at.value + 1 - MAIN.length} / ${BACKUP.length}`)
    const go = (n) => { at.value = Math.max(0, Math.min(SLIDES.length - 1, n)) }
    const fit = () => { scale.value = Math.min(innerWidth / 1280, (innerHeight - 52) / 720) }
    const close = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); emit('close') }
    const toggleFull = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      else root.value?.requestFullscreen?.().catch(() => {})
    }

    const onKey = (e) => {
      if (e.key === 'Enter' && e.target?.closest?.('.deck__body a, .deck__body button')) return
      if (e.altKey || e.ctrlKey || e.metaKey || e.target?.tagName === 'SELECT') return
      const keys = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, Enter: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1, Backspace: -1 }
      if (e.key in keys) { e.preventDefault(); go(at.value + keys[e.key]) }
      else if (e.key === 'Home') { e.preventDefault(); go(0) }
      else if (e.key === 'End') { e.preventDefault(); go(MAIN.length - 1) }
      else if (e.key === 'f' || e.key === 'F') toggleFull()
      else if (e.key === 'Escape' && !document.fullscreenElement) close()
    }
    let startX = null
    const touchStart = (e) => { startX = e.touches[0].clientX }
    const touchEnd = (e) => {
      if (startX === null) return
      const dx = e.changedTouches[0].clientX - startX
      if (Math.abs(dx) > 50) go(at.value + (dx < 0 ? 1 : -1))
      startX = null
    }
    const onFull = () => { full.value = !!document.fullscreenElement; fit() }

    onMounted(async () => {
      fit()
      addEventListener('resize', fit)
      addEventListener('keydown', onKey)
      document.addEventListener('fullscreenchange', onFull)
      document.body.style.overflow = 'hidden'
      await nextTick()
      root.value?.focus()
      root.value?.requestFullscreen?.().catch(() => {})
    })
    onBeforeUnmount(() => {
      removeEventListener('resize', fit)
      removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFull)
      document.body.style.overflow = ''
    })

    return {
      SLIDES, MAIN, GROUPS, TOPICS, indexOf, DIVIDERS, BARS, PAPER_LINKS, ROUTER_EXAMPLE, home, teori, metode, arsi, CLASSIFY, SUMMARY, QA, TRANSLATIONS,
      ANSWERS, CATEGORIES, CONFUSION, F1, LIMITS, NEXT, QA_ERRORS, RANGES, SUMMARY_SAMPLE, TERM_ERRORS, SITE, SITE_NOTE, TOOLS,
      at, slide, label, scale, root, full, go, close, toggleFull, touchStart, touchEnd, decimal, percent,
    }
  },
  template: `
    <div ref="root" class="deck" tabindex="-1" role="dialog" aria-modal="true" aria-label="Presentasi" @touchstart.passive="touchStart" @touchend="touchEnd">
      <div class="deck__room">
        <article class="deck__slide" :style="{ transform: 'translate(-50%, -50%) scale(' + scale + ')' }" :aria-label="'Slide ' + label + ': ' + slide.title">
          <transition name="deck" mode="out-in"><div :key="at" class="deck__body" :class="'deck__body--' + slide.key">

            <template v-if="slide.key === 'sampul'">
              <div class="deck__cover">
                <div><span class="eyebrow">UAS Natural Language Processing · S-2 Magister Teknik Informatika</span>
                  <h1>MineBrief ID: chatbot berita dan laporan tambang</h1>
                  <p>Tanya, ringkas, terjemahkan, dan periksa risiko dari berita atau laporan PDF dengan kalimat biasa. Semua model NLP berjalan langsung di browser.</p>
                  <dl><div><dt>Nama</dt><dd>Muhammad Al farisy</dd></div><div><dt>NIM</dt><dd>251012000019</dd></div><div><dt>Program studi</dt><dd>S-2 Magister Teknik Informatika, Universitas Pamulang</dd></div></dl></div>
                <figure><img src="img/presentasi/web-tanya.jpg" alt="Chatbot menjawab tujuh pekerja terjebak longsor, beserta kalimat sumbernya"><figcaption>Jawaban nyata chatbot: “tujuh”, lengkap dengan kalimat sumber dan keyakinan 73%.</figcaption></figure>
              </div>
            </template>

            <template v-else-if="DIVIDERS[slide.key]">
              <div class="deck__divider"><b>{{ DIVIDERS[slide.key][0] }}</b><h1>{{ DIVIDERS[slide.key][1] }}</h1><p>{{ DIVIDERS[slide.key][2] }}</p></div>
            </template>

            <template v-else-if="slide.key === 'terima'">
              <div class="deck__thanks"><span class="eyebrow">Penutup</span><h1>Terima kasih</h1><p>Silakan bertanya.</p>
                <dl><div><dt>Website</dt><dd>mhdalfarisy.github.io/Nlp_Chatbot</dd></div><div><dt>Kode dan notebook</dt><dd>github.com/mhdalfarisy/Nlp_Chatbot</dd></div></dl>
                <small>Muhammad Al farisy · 251012000019 · S-2 Magister Teknik Informatika Universitas Pamulang</small></div>
            </template>

            <template v-else>
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>{{ slide.title }}</h2></header>

              <div v-if="slide.key === 'cadangan'" class="deck__cards deck__cards--3 deck__topics"><button v-for="t in TOPICS" :key="t[0]" type="button" class="deck__box" @click="go(indexOf(t[0]))"><h3>{{ t[1] }}</h3><p>{{ t[2] }}</p><span>Buka →</span></button></div>

              <div v-else-if="slide.key === 'latar'" class="deck__two">
                <ul class="deck__points deck__points--s">
                  <li><b>Harga bergerak cepat.</b> Emas menembus US$5.000 per ons pada 26 Januari 2026, lalu berada di kisaran US$3.700 pada 11 Desember 2026.</li>
                  <li><b>Hilirisasi mengubah industri.</b> AMMAN menyelesaikan smelter 900 ribu ton konsentrat per tahun dan menargetkan katoda tembaga naik dua kali lipat.</li>
                  <li><b>Laporan PDF panjang dan berbahasa Inggris.</b> Rilis kinerja AMMAN 9M 2026 saja berisi 15 halaman angka produksi, biaya, utang, dan cadangan.</li>
                  <li><b>Model umum belum cukup.</b> Belum ada dataset NLP terbuka berbahasa Indonesia khusus tambang, istilah teknis sering salah diterjemahkan (longsor menjadi avalanche), dan model tanya jawab hanya membaca teks pendek.</li>
                </ul>
                <div class="deck__stack">
                  <figure class="deck__box"><h3>Harga emas dunia (US$ per ons)</h3>
                    <div v-for="p in home.PRICES" :key="p.when" class="deck__bar deck__bar--wide"><span>{{ p.when }}<small>{{ p.note }}</small></span><i><b :style="{ width: p.usd / 5042 * 100 + '%' }"></b></i><em>{{ p.text }}</em></div></figure>
                  <figure class="deck__box"><h3>Katoda tembaga AMMAN (ton)</h3>
                    <div v-for="p in home.CATHODE" :key="p.when" class="deck__bar deck__bar--wide"><span>{{ p.when }}<small v-if="p.note">{{ p.note }}</small></span><i><b :class="{ 'is-partial': p.note }" :style="{ width: p.ton / 162662 * 100 + '%' }"></b></i><em>{{ p.text }}</em></div></figure>
                </div>
              </div>

              <ol v-else-if="slide.key === 'rumusan'" class="deck__rq"><li v-for="q in home.QUESTIONS" :key="q[0]" class="deck__box"><b>{{ q[0] }}</b><div><h3>{{ q[1] }}</h3><p>{{ q[2] }}</p></div></li></ol>

              <table v-else-if="slide.key === 'jurnal'" class="deck__table deck__table--compact deck__table--grid"><thead><tr><th scope="col">Penelitian</th><th scope="col">Topik</th><th scope="col">Hasil</th><th scope="col">Kaitan dengan penelitian ini</th></tr></thead>
                <tbody><tr v-for="p in home.PAPERS" :key="p[0]"><th scope="row">{{ p[0] }}<small class="deck__cell-sub">{{ p[1] }}</small></th><td class="is-yellow">{{ p[2] }}</td><td class="is-soft">{{ p[3] }}</td><td class="is-soft">{{ p[4] }}</td></tr></tbody></table>

              <template v-else-if="slide.key === 'temuan'">
                <div class="deck__cards deck__cards--3"><div v-for="f in home.FIGURES" :key="f[1]" class="deck__box"><b class="deck__big deck__big--m">{{ f[0] }}</b><h3>{{ f[1] }}</h3><p>{{ f[2] }}</p></div></div>
                <p class="deck__note"><b>Posisi penelitian ini:</b> jurnal terdahulu masing-masing membahas satu tugas atau bidang lain. MineBrief ID menggabungkan klasifikasi, ringkasan, terjemahan, dan tanya jawab untuk berita tambang berbahasa Indonesia dan laporan berbahasa Inggris, lalu menjalankannya di browser tanpa server.</p>
              </template>

              <ol v-else-if="slide.key === 'tujuan'" class="deck__cards deck__cards--3"><li v-for="(g, i) in home.GOALS" :key="g[0]" class="deck__box deck__goal"><i>{{ i + 1 }}</i><div><h3>{{ g[0] }}</h3><p class="is-small">{{ g[1] }}</p></div></li></ol>

              <div v-else-if="slide.key === 'manfaat'" class="deck__cards deck__cards--3"><div v-for="b in home.BENEFITS" :key="b[1]" class="deck__box deck__box--tall"><i class="deck__dot" :style="{ background: b[0] }"></i><h3>{{ b[1] }}</h3><p>{{ b[2] }}</p></div></div>

              <ol v-else-if="slide.key === 'alurTeori'" class="deck__steps"><li v-for="(s, i) in teori.STEPS" :key="s[0]"><i>{{ i + 1 }}</i><b>{{ s[0] }}</b><p><b class="is-yellow">{{ s[1] }}.</b> {{ s[2] }}</p></li></ol>

              <template v-else-if="slide.key === 'token'">
                <p class="deck__lead">Model tidak membaca huruf, tetapi nomor. Tokenizer memecah kalimat menjadi potongan kata dari kosakatanya (subword, SentencePiece; Kudo &amp; Richardson, 2018), lalu menggantinya dengan nomor.</p>
                <div class="deck__tokens"><div v-for="t in teori.TOKENS" :key="t[0]" class="deck__box deck__box--s"><span>{{ t[0] }}</span><ol><li v-for="(k, i) in t[1]" :key="i">{{ k[0] }}<small>{{ k[1] }}</small></li></ol></div></div>
                <p class="deck__note">Kata umum seperti <b>emas</b> cukup satu token. Istilah tambang seperti <b>pengupasan</b> dan <b>hilirisasi</b> pecah menjadi tiga, karena tidak ada utuh di kosakata model.</p>
              </template>

              <template v-else-if="slide.key === 'embedding'">
                <p class="deck__lead">Satu kalimat diwakili 384 angka, rata-rata dari angka semua tokennya. Kalimat yang maknanya dekat menghasilkan angka yang mirip (Sentence-BERT; Reimers &amp; Gurevych, 2019).</p>
                <p class="deck__formula">kemiripan(A, B) = (A · B) / (|A| × |B|)</p>
                <div class="deck__box"><h3>Dibandingkan dengan “Produksi emas naik tahun ini”</h3>
                  <div v-for="s in teori.SIMILAR" :key="s[0]" class="deck__hbar" :class="{ 'is-best': s[1] > .5 }"><span>{{ s[0] }}<small>{{ s[2] }}</small></span><i><b :style="{ width: Math.max(0, s[1]) * 100 + '%' }"></b></i><em>{{ decimal(s[1], 3) }}</em></div></div>
                <p class="deck__note">Kalimat <b>bahasa Inggris</b> dengan arti yang sama justru paling mirip. Inilah sebabnya pertanyaan Indonesia bisa menemukan isi laporan berbahasa Inggris.</p>
              </template>

              <template v-else-if="slide.key === 'peta'">
                <p class="deck__lead">Tiap titik adalah satu dari 54 berita contoh, diletakkan dari embedding saja tanpa diberi tahu kategorinya. Titik kuning: kategori pada judul panel.</p>
                <div class="deck__panels"><figure v-for="p in teori.PANELS" :key="p.name"><svg viewBox="0 0 200 160" role="img" :aria-label="'Sebaran berita ' + p.name"><rect width="200" height="160" rx="8" fill="#121820"/><circle v-for="(d, i) in p.dots" :key="i" :cx="d.x" :cy="d.y" :r="d.on ? 5 : 3.5" :fill="d.on ? '#FFC21A' : '#3A4652'"/></svg><figcaption>{{ p.name }}</figcaption></figure></div>
                <p class="deck__note">Rata-rata kemiripan berita <b>sekategori 0,51</b>, sedangkan <b>antarkategori 0,29</b>. Karena sudah cukup terpisah, empat contoh per kategori bisa dipakai untuk melatih pengklasifikasi. (384 angka diringkas jadi dua dengan PCA, sekitar 27% ragam.)</p>
              </template>

              <template v-else-if="slide.key === 'attention'">
                <p class="deck__lead">Semua model di sini memakai Transformer (Vaswani dkk., 2017). Sebelum menentukan makna sebuah token, model melihat seluruh kalimat dan memilih token mana yang perlu diperhatikan. Contoh: kata <b>bunga</b> bisa berarti suku bunga atau tanaman.</p>
                <p class="deck__formula">Attention(Q, K, V) = softmax(Q · Kᵀ / √d) · V</p>
                <div class="deck__cards deck__cards--3"><div v-for="q in teori.QKV" :key="q[0]" class="deck__box"><h3 class="is-yellow">{{ q[0] }}</h3><p>{{ q[1] }}</p></div></div>
                <p class="deck__note"><b>Softmax</b> mengubah skor menjadi bobot yang jumlahnya 1. Contoh hitungan sederhana: skor 2, 1, dan 0 menjadi bobot <b>0,67</b>, <b>0,24</b>, dan <b>0,09</b>. Token dengan skor tertinggi paling berpengaruh.</p>
              </template>

              <template v-else-if="slide.key === 'ukuranModel'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Model</th><th scope="col">Bagian</th><th scope="col">Lapisan</th><th scope="col">Attention head</th><th scope="col">Panjang vektor</th><th scope="col">Dipakai untuk</th></tr></thead>
                  <tbody><tr v-for="s in teori.SIZES" :key="s[0]"><th scope="row">{{ s[0] }}</th><td v-for="(c, i) in s.slice(1)" :key="i" :class="{ 'is-soft': i === 4 }">{{ c }}</td></tr></tbody></table>
                <p class="deck__plain is-soft">BERT (Devlin dkk., 2019) memakai encoder saja dan membaca kalimat dari dua arah. XLM-RoBERTa (Conneau dkk., 2020) memakai cara serupa untuk 100 bahasa. Model terjemahan menambahkan decoder untuk menulis kalimat baru.</p>
              </template>

              <template v-else-if="slide.key === 'klasifikasi'">
                <div class="deck__cards deck__cards--2"><div v-for="c in teori.CLASSIFIERS" :key="c[0]" class="deck__box"><h3 class="is-yellow">{{ c[0] }}</h3><p>{{ c[1] }}</p></div></div>
                <p class="deck__formula">P(kategori) = softmax(W · x + b)</p>
                <p class="deck__plain is-soft">x adalah embedding berita. Logistic Regression memberi skor untuk tiap kategori, lalu softmax mengubahnya menjadi peluang. Zero-shot memakai pendekatan entailment (Yin dkk., 2019).</p>
              </template>

              <template v-else-if="slide.key === 'retriever'">
                <p class="deck__lead">Model tanya jawab hanya bisa membaca teks pendek. Dokumen dipotong, lalu dicari tiga potongan paling relevan: pola <b>retriever dan reader</b> (Karpukhin dkk., 2020). Contoh: <b>“Berapa lama perbaikan pabrik penggerusan berlangsung?”</b></p>
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Berita</th><th scope="col" class="num">Kemiripan makna</th><th scope="col" class="num">+ kecocokan kata</th><th scope="col">Jawaban dibaca</th><th scope="col" class="num">Keyakinan</th></tr></thead>
                  <tbody><tr v-for="(r, i) in teori.RETRIEVED" :key="r[0]" :class="{ 'is-pick': !i }"><th scope="row">{{ r[0] }}</th><td class="num">{{ decimal(r[1], 3) }}</td><td class="num">{{ decimal(r[2], 3) }}</td><td>{{ r[3] }}</td><td class="num">{{ decimal(r[4] * 100, 0) }}%</td></tr></tbody></table>
                <p class="deck__note">Dari makna saja, dua berita teratas <b>hampir seri</b> (0,619 dan 0,617). Kecocokan kata membuat berita yang benar unggul jauh.</p>
              </template>

              <div v-else-if="slide.key === 'reader'" class="deck__two">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Token</th><th scope="col" class="num">Peluang awal</th><th scope="col" class="num">Peluang akhir</th></tr></thead>
                  <tbody><tr v-for="s in teori.SPAN" :key="s[0]"><th scope="row">{{ s[0] }}</th><td v-for="i in [1, 2]" :key="i" class="num" :style="{ background: 'rgb(255 194 26 / ' + s[i] * .45 + ')' }">{{ decimal(s[i], 3) }}</td></tr></tbody></table>
                <div class="deck__stack"><p class="deck__note">Jawaban dimulai di <b>11</b> dan berakhir di <b>hari</b>. Skornya 0,808 × 0,884 = <b>0,714</b>, jauh di atas skor “tidak ada jawaban”, yaitu 0,002.</p>
                  <p class="is-soft">Model dilatih dengan SQuAD 2.0, yang memuat soal tanpa jawaban (Rajpurkar dkk., 2018). Karena itu chatbot bisa mengaku tidak menemukan jawaban.</p>
                  <small>Tabel ini memakai satu kalimat dan pertanyaan yang sedikit lebih pendek, jadi skornya berbeda dengan tabel retriever.</small></div>
              </div>

              <template v-else-if="slide.key === 'rag'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Pembeda</th><th scope="col">MineBrief ID (ekstraktif)</th><th scope="col">RAG generatif (Lewis dkk., 2020)</th></tr></thead>
                  <tbody><tr v-for="r in teori.RAG" :key="r[0]"><th scope="row">{{ r[0] }}</th><td class="is-yellow">{{ r[1] }}</td><td class="is-soft">{{ r[2] }}</td></tr></tbody></table>
                <p class="deck__note">Cara ekstraktif dipilih karena angka di laporan keuangan <b>harus bisa ditelusuri</b> ke kalimat dan halaman aslinya.</p>
              </template>

              <div v-else-if="slide.key === 'ringkasTerjemah'" class="deck__cards deck__cards--2 deck__cards--fill">
                <div class="deck__box"><h3 class="is-yellow">Ringkasan: memilih atau menulis ulang</h3>
                  <p><b>Ekstraktif</b> memilih kalimat asli yang paling dekat dengan inti dokumen. Ini yang dipakai website.</p>
                  <p><b>Abstraktif</b> menulis kalimat baru. bert2bert memakai BERT sebagai encoder dan decoder (Rothe dkk., 2020), diuji di Eksperimen 2.</p>
                  <p class="deck__formula">skor = kedekatan ke inti + 0,25 × posisi</p><small>Kalimat awal mendapat nilai lebih, dan kalimat yang isinya berulang dilewati.</small></div>
                <div class="deck__box"><h3 class="is-yellow">Terjemahan: glosarium memberi istilah yang benar</h3>
                  <p>opus-mt (Tiedemann &amp; Thottingal, 2020) dilatih dengan teks umum, jadi istilah tambang sering meleset.</p>
                  <ol class="deck__swap"><li><small>Kalimat asli</small>Biaya tunai per ons emas turun …</li><li><small>Istilah diganti lebih dulu</small><b>cash cost</b> per ons emas turun …</li><li><small>Hasil model</small><b>Cash cost</b> per ounce of gold drops …</li></ol>
                  <small>Dinu dkk. (2019) melatih model agar mengikuti istilah. Di sini istilah diganti sebelum diterjemahkan, tanpa melatih ulang.</small></div>
              </div>

              <div v-else-if="slide.key === 'istilah'" class="deck__cards deck__cards--3 deck__terms"><div v-for="g in teori.GLOSSARY" :key="g[0]" class="deck__box"><h3>{{ g[0] }}</h3><p>{{ g[1] }}</p></div></div>

              <ol v-else-if="slide.key === 'alurMetode'" class="deck__steps deck__steps--5"><li v-for="(f, i) in metode.FLOW" :key="f[0]"><i>{{ i + 1 }}</i><b>{{ f[0] }}</b><p>{{ f[1] }}</p></li></ol>

              <template v-else-if="slide.key === 'korpus'">
                <table class="deck__table deck__table--grid deck__table--compact"><thead><tr><th scope="col">Kategori</th><th scope="col" class="num">Latih</th><th scope="col" class="num">Uji</th><th scope="col" class="num">Rata-rata kata</th><th scope="col">Terpendek–terpanjang</th><th scope="col">Contoh judul</th></tr></thead>
                  <tbody><tr v-for="c in metode.CORPUS" :key="c[0]"><th scope="row">{{ c[0] }}</th><td class="num">4</td><td class="num">4</td><td class="num">{{ c[1] }}</td><td>{{ c[2] }} dan {{ c[3] }}</td><td class="is-soft">{{ c[4] }}</td></tr></tbody></table>
                <p class="deck__note"><b>Beritanya sintetis.</b> Ditulis khusus untuk penelitian dengan gaya berita daring; nama perusahaan dan angkanya fiktif. Website memuat 54 berita contoh: 48 dari MineBrief-Bench dan 6 tambahan.</p>
              </template>

              <div v-else-if="slide.key === 'pendukung'" class="deck__cards deck__cards--4 deck__cards--fill"><div v-for="o in metode.OTHER" :key="o[1]" class="deck__box"><b class="deck__big deck__big--l">{{ o[0] }}</b><h3>{{ o[1] }}</h3><p>{{ o[2] }}</p></div></div>

              <template v-else-if="slide.key === 'rancangan'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Eksperimen</th><th scope="col">Data</th><th scope="col">Yang dibandingkan</th><th scope="col">Metrik</th></tr></thead>
                  <tbody><tr v-for="d in metode.DESIGN" :key="d[0]"><th scope="row">{{ d[0] }}</th><td>{{ d[1] }}</td><td>{{ d[2] }}</td><td class="is-yellow">{{ d[3] }}</td></tr></tbody></table>
                <p class="deck__note"><b>Ke-48 beritanya sintetis:</b> ditulis khusus untuk penelitian, nama perusahaan dan angkanya fiktif. Laporan PDF-nya asli, yaitu rilis kinerja AMMAN 9M 2026.</p>
                <p class="deck__plain is-soft">Semua eksperimen dijalankan di Google Colab dengan CPU. Kode dan notebooknya ada di folder penelitian pada repo GitHub.</p>
              </template>

              <table v-else-if="slide.key === 'pengaturan'" class="deck__table deck__table--grid"><thead><tr><th scope="col">Metode</th><th scope="col">Pengaturan</th></tr></thead>
                <tbody><tr v-for="s in metode.SETTINGS" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="is-soft">{{ s[1] }}</td></tr></tbody></table>

              <table v-else-if="slide.key === 'rumus'" class="deck__table deck__table--compact"><thead><tr><th scope="col">Metrik</th><th scope="col">Rumus</th><th scope="col" class="num">Nilai</th><th scope="col">Hitungan dengan angka penelitian ini</th></tr></thead>
                <tbody><tr v-for="m in metode.METRICS" :key="m[0]"><th scope="row">{{ m[0] }}</th><td><code>{{ m[1] }}</code></td><td class="num deck__val">{{ m[2] }}</td><td class="is-soft">{{ m[3] }}</td></tr></tbody></table>

              <div v-else-if="slide.key === 'e1'" class="deck__two">
                <div class="deck__box"><h3>Macro-F1 pada 24 berita uji</h3><div v-for="(b, i) in BARS.e1" :key="b.name" class="deck__hbar" :class="{ 'is-best': !i }"><span>{{ b.name }}</span><i><b :style="{ width: b.value * 100 + '%' }"></b></i><em>{{ b.text }}</em></div></div>
                <div class="deck__stack"><table class="deck__table deck__table--grid"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Waktu CPU</th></tr></thead>
                  <tbody><tr v-for="(c, i) in CLASSIFY" :key="c.name" :class="{ 'is-pick': !i }"><th scope="row">{{ c.name }}</th><td class="num">{{ percent(c.acc, 1) }}</td><td class="num">{{ decimal(c.sec, 1) }} dtk</td></tr></tbody></table>
                  <p class="deck__note">Embedding terlatih + pengklasifikasi sederhana mendapat skor tertinggi, tetapi selisihnya dengan TF-IDF hanya <b>satu berita</b>. IndoBERT lebih rendah, kemungkinan karena 24 contoh terlalu sedikit untuk melatih ulang model besar.</p></div>
              </div>

              <div v-else-if="slide.key === 'e1Detail'" class="deck__two deck__two--even">
                <div class="deck__stack"><h3 class="deck__sub">F1 tiap kategori</h3>
                  <table class="deck__table deck__heat"><thead><tr><th scope="col">Metode</th><th v-for="c in CATEGORIES" :key="c" scope="col">{{ c }}</th></tr></thead>
                    <tbody><tr v-for="m in F1" :key="m[0]"><th scope="row">{{ m[0] }}</th><td v-for="(v, i) in m[1]" :key="i" :style="{ background: 'rgb(255 194 26 / ' + v * .3 + ')' }">{{ decimal(v, 2) }}</td></tr></tbody></table>
                  <p class="is-small is-soft">Zero-shot tidak mengenali satu pun berita Lingkungan-Sosial (F1 0) dan lemah di Korporasi (0,40).</p></div>
                <div class="deck__stack"><h3 class="deck__sub">Confusion matrix: Embedding + LogReg</h3>
                  <table class="deck__table deck__heat"><thead><tr><th scope="col">Sebenarnya ↓</th><th v-for="c in CATEGORIES" :key="c" scope="col">{{ c }}</th></tr></thead>
                    <tbody><tr v-for="(r, i) in CONFUSION" :key="i"><th scope="row">{{ CATEGORIES[i] }}</th><td v-for="(v, k) in r" :key="k" :class="{ 'is-faint': !v, 'is-bad': v && i !== k }" :style="{ background: v && i === k ? 'rgb(74 222 128 / ' + v * .08 + ')' : null }">{{ v }}</td></tr></tbody></table>
                  <p class="is-small is-soft">Satu-satunya yang salah: “Produksi emas triwulan ketiga turun akibat perbaikan pabrik” ditebak Harga &amp; Pasar, karena kata emas, turun, dan ons juga sering muncul di berita harga.</p></div>
              </div>

              <template v-else-if="slide.key === 'e2'">
                <div class="deck__two">
                  <div class="deck__box"><h3>ROUGE-L pada 12 berita</h3><div v-for="(b, i) in BARS.e2" :key="b.name" class="deck__hbar" :class="{ 'is-best': !i }"><span>{{ b.name }}</span><i><b :style="{ width: b.value * 100 + '%' }"></b></i><em>{{ b.text }}</em></div></div>
                  <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Model</th><th scope="col" class="num">R-1</th><th scope="col" class="num">R-2</th><th scope="col" class="num">R-L</th><th scope="col" class="num">Waktu</th></tr></thead>
                    <tbody><tr v-for="(s, i) in SUMMARY" :key="s.name" :class="{ 'is-pick': !i }"><th scope="row">{{ s.name }}</th><td class="num">{{ decimal(s.r1, 3) }}</td><td class="num">{{ decimal(s.r2, 3) }}</td><td class="num">{{ decimal(s.rl, 3) }}</td><td class="num">{{ decimal(s.sec, 1) }} dtk</td></tr></tbody></table>
                </div>
                <table class="deck__table deck__table--compact deck__table--grid"><tbody><tr v-for="s in SUMMARY_SAMPLE" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="is-soft">{{ s[1] }}</td></tr></tbody></table>
                <p class="deck__plain is-soft">Kalimat pertama berita biasanya sudah memuat intinya. Pada contoh ini bert2bert hanya menyalin kalimat pertama; t5-base menambah penyebab kenaikan, tetapi lebih panjang. Keduanya tidak menyebut recovery rate.</p>
              </template>

              <div v-else-if="slide.key === 'e3'" class="deck__two">
                <div class="deck__stack"><div class="deck__box"><h3>Jawaban benar dari 16 pertanyaan</h3><div v-for="(b, i) in BARS.e3" :key="b.name" class="deck__hbar" :class="{ 'is-best': !i }"><span>{{ b.name }}</span><i><b :style="{ width: b.value * 100 + '%' }"></b></i><em>{{ b.text }}</em></div></div>
                  <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Halaman benar</th><th scope="col" class="num">Waktu per soal</th></tr></thead>
                    <tbody><tr v-for="(q, i) in QA" :key="q.name" :class="{ 'is-pick': !i }"><th scope="row">{{ q.name }}</th><td class="num">{{ percent(q.page, 1) }}</td><td class="num">{{ decimal(q.sec, 1) }} dtk</td></tr></tbody></table></div>
                <div class="deck__stack"><p class="deck__note">Pertanyaan berbahasa Indonesia bisa menemukan bagian laporan yang <b>berbahasa Inggris</b>, dan waktunya sekitar <b>20 kali lebih singkat</b> karena model hanya membaca tiga potongan.</p>
                  <p class="deck__note"><b>Penilaian otomatisnya terlalu ketat.</b> Diperiksa manual, cara dengan pencarian benar <b>11 dari 16</b> dan tanpa pencarian <b>9 dari 16</b>. Jadi selisih sebenarnya lebih kecil daripada skor otomatis.</p>
                  <p class="deck__note"><b>Kenaikan ketepatannya belum terbukti.</b> Dengan 16 soal, uji McNemar memberi p = 0,25.</p></div>
              </div>

              <table v-else-if="slide.key === 'e3Salah'" class="deck__table deck__table--compact deck__table--grid"><thead><tr><th scope="col">Yang ditanya</th><th scope="col">Jawaban model</th><th scope="col">Seharusnya</th><th scope="col">Sebabnya</th></tr></thead>
                <tbody><tr v-for="e in QA_ERRORS" :key="e[0]"><th scope="row">{{ e[0] }}</th><td :class="e[4] ? 'is-ok' : 'is-bad'">{{ e[1] }}</td><td>{{ e[2] }}</td><td class="is-soft">{{ e[3] }}</td></tr></tbody></table>

              <template v-else-if="slide.key === 'e4'">
                <div class="deck__box"><h3>Istilah tambang yang diterjemahkan dengan tepat (27 istilah)</h3><div v-for="(b, i) in BARS.e4" :key="b.name" class="deck__hbar" :class="{ 'is-best': !i }"><span>{{ b.name }}</span><i><b :style="{ width: b.value * 100 + '%' }"></b></i><em>{{ b.text }}</em></div></div>
                <table class="deck__table deck__table--compact deck__table--grid"><thead><tr><th scope="col">Kalimat asli</th><th scope="col">Tanpa glosarium</th><th scope="col">Dengan glosarium</th></tr></thead>
                  <tbody><tr v-for="t in TRANSLATIONS" :key="t[0]"><td>{{ t[0] }}</td><td class="is-bad" lang="en">{{ t[1] }}</td><td class="is-ok" lang="en">{{ t[2] }}</td></tr></tbody></table>
              </template>

              <template v-else-if="slide.key === 'e4Salah'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Istilah</th><th scope="col">Hasil</th><th scope="col">Seharusnya</th><th scope="col">Sebabnya</th></tr></thead>
                  <tbody><tr v-for="e in TERM_ERRORS" :key="e[0]"><th scope="row">{{ e[0] }}</th><td class="is-bad" lang="en">{{ e[1] }}</td><td class="is-ok" lang="en">{{ e[2] }}</td><td class="is-soft">{{ e[3] }}</td></tr></tbody></table>
                <p class="deck__note">Yang dinilai <b>hanya istilahnya, bukan kelancaran kalimat</b>. Semua istilah uji juga sudah ada di glosarium, jadi hasil untuk istilah baru bisa lebih rendah.</p>
              </template>

              <template v-else-if="slide.key === 'rentang'">
                <div class="deck__box"><p class="is-small is-soft">Garis kuning: rentang kepercayaan 95% (Wilson). Titik putih: skor yang didapat.</p>
                  <div v-for="r in RANGES" :key="r[0]" class="deck__range"><span>{{ r[0] }}<small>{{ r[1] }} benar</small></span><i><u :style="{ left: r[3] + '%', width: r[4] - r[3] + '%' }"></u><b :style="{ left: r[2] + '%' }"></b></i><em>{{ decimal(r[3], 0) }}–{{ decimal(r[4], 0) }}%</em></div></div>
                <ul class="deck__points deck__points--s"><li><b>Klasifikasi:</b> embedding dan TF-IDF belum bisa dibedakan (selisih satu berita, p = 1). Embedding jelas di atas zero-shot (p paling besar 0,04).</li>
                  <li><b>Tanya jawab:</b> tiga soal membaik dan tidak ada yang memburuk, tetapi 16 soal belum cukup untuk membuktikannya (p = 0,25).</li>
                  <li><b>Glosarium:</b> 10 kalimat membaik, 10 tetap, tidak ada yang memburuk. Perbedaannya nyata untuk istilah di glosarium (p = 0,002).</li></ul>
                <small>Uji McNemar eksak untuk klasifikasi dan tanya jawab, uji tanda untuk glosarium. Nilai p di bawah 0,05 biasanya dianggap nyata.</small>
              </template>

              <template v-else-if="slide.key === 'versiWeb'">
                <p class="deck__lead">Kosakata model dipangkas ke bahasa Indonesia dan Inggris, lalu bobotnya disimpan dalam 8 bit. Model tanya jawab menyusut dari <b>1.110 MB menjadi 115 MB</b>, model pencarian dari <b>471 MB menjadi 36 MB</b>.</p>
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Pengujian</th><th scope="col" class="num">Model asli</th><th scope="col" class="num">Versi website</th></tr></thead>
                  <tbody><tr v-for="s in SITE" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="num">{{ s[1] }}</td><td class="num deck__val">{{ s[2] }}</td></tr></tbody></table>
                <p class="deck__note">{{ SITE_NOTE }}</p>
                <small>Ringkasan di website memilih kalimat inti, sedangkan model asli (bert2bert) menulis kalimat baru. Batas keyakinan disetel dengan soal berita yang sama, jadi dua baris terakhir bisa lebih baik daripada pemakaian nyata.</small>
              </template>

              <div v-else-if="slide.key === 'batas'" class="deck__box deck__box--wide"><ul class="deck__marks deck__marks--bad"><li v-for="l in LIMITS" :key="l">{{ l }}</li></ul></div>

              <ol v-else-if="slide.key === 'simpulan'" class="deck__rq deck__rq--answers"><li v-for="a in ANSWERS" :key="a[0]" class="deck__box"><b>{{ a[0].split(' · ')[0] }}</b><div><h3>{{ a[0].split(' · ')[1] }}</h3><p>{{ a[2] }}</p></div></li></ol>

              <ol v-else-if="slide.key === 'saran'" class="deck__num deck__num--big"><li v-for="(s, i) in NEXT" :key="s"><i>{{ i + 1 }}</i>{{ s }}</li></ol>

              <div v-else-if="slide.key === 'chatbot'" class="deck__two deck__two--shot">
                <figure class="deck__shot"><img src="img/presentasi/web-chatbot.jpg" alt="Halaman Chatbot: panel dokumen, model di browser, dan percakapan"></figure>
                <div class="deck__stack deck__stack--tight">
                  <div class="deck__box deck__box--s"><h3>Sumber dokumen</h3><p class="is-small">54 berita contoh, teks tempelan, atau laporan PDF yang diunggah sendiri.</p></div>
                  <div class="deck__box deck__box--s"><h3>Satu kalimat, banyak alat</h3><p class="is-small">Tanya jawab, ringkasan, terjemahan, klasifikasi, radar risiko, dan angka kunci.</p></div>
                  <div class="deck__box deck__box--s"><h3>Model di browser</h3><p class="is-small">Tiap model diunduh sekali saat pertama dipakai. Dokumen tidak dikirim ke server.</p></div>
                  <div class="deck__box deck__box--s"><h3>Jawaban bisa diperiksa</h3><p class="is-small">Kalimat sumber, judul berita atau halaman PDF, dan tingkat keyakinan selalu ditampilkan.</p></div></div>
              </div>

              <div v-else-if="slide.key === 'contohTanya'" class="deck__two deck__two--shot">
                <figure class="deck__shot"><img src="img/presentasi/web-tanya.jpg" alt="Pertanyaan berapa pekerja yang terjebak longsor dijawab tujuh"><figcaption>Pertanyaan “Berapa pekerja yang terjebak longsor?” di website.</figcaption></figure>
                <div class="deck__stack deck__stack--tight">
                  <div class="deck__box deck__box--s"><h3>1. Pencarian</h3><p class="is-small">MiniLM mencari potongan berita yang paling dekat maknanya dengan pertanyaan.</p></div>
                  <div class="deck__box deck__box--s"><h3>2. Reader</h3><p class="is-small">XLM-RoBERTa menandai jawaban <b>tujuh</b> di dalam kalimat sumber.</p></div>
                  <div class="deck__box deck__box--s"><h3>3. Bukti</h3><p class="is-small">Judul berita dan keyakinan 73% ditampilkan. Kandidat jawaban lain bisa dibuka.</p></div>
                  <p class="is-small is-faint">3 langkah, 8,7 detik termasuk memuat model untuk pertama kali.</p></div>
              </div>

              <div v-else-if="slide.key === 'contohTerjemah'" class="deck__two deck__two--shot">
                <figure class="deck__shot"><img src="img/presentasi/web-terjemah.jpg" alt="Ringkasan berita longsor dan terjemahannya ke bahasa Inggris berdampingan"><figcaption>Perintah “ringkas berita longsor lalu terjemahkan ke bahasa Inggris”.</figcaption></figure>
                <div class="deck__stack deck__stack--tight">
                  <div class="deck__box deck__box--s"><h3>Router memilih dua alat</h3><p class="is-small">Ringkasan, lalu terjemahan, berurutan dalam satu pesan.</p></div>
                  <div class="deck__box deck__box--s"><h3>Ringkasan ekstraktif</h3><p class="is-small">Dua kalimat inti dipilih dari berita aslinya.</p></div>
                  <div class="deck__box deck__box--s"><h3>Terjemahan + glosarium</h3><p class="is-small">opus-mt menerjemahkan; glosarium menjaga istilah: <b>dini hari = early morning</b>, <b>longsor = landslide</b>.</p></div>
                  <p class="is-small is-faint">4 langkah, 14,2 detik termasuk memuat model terjemahan.</p></div>
              </div>

              <ol v-else-if="slide.key === 'tahap'" class="deck__cards deck__cards--5 deck__cards--fill"><li v-for="(s, i) in arsi.STAGES" :key="s[0]" class="deck__box deck__stage"><b class="deck__big deck__big--m">{{ i + 1 }}</b><h3>{{ s[0] }}</h3><small class="is-yellow">{{ s[1] }}</small><p class="is-small">{{ s[2] }}</p><p class="deck__io">{{ s[3] }}</p></li></ol>

              <div v-else-if="slide.key === 'router'" class="deck__two">
                <div class="deck__box"><h3>Alat yang bisa dipilih router</h3><ul class="deck__tools"><li v-for="(t, k) in TOOLS" :key="k"><b>{{ t.label }}</b><small>{{ t.model }}</small></li></ul></div>
                <div class="deck__stack"><div class="deck__box"><h3>Contoh: “ringkas berita longsor lalu terjemahkan”</h3>
                  <ol class="deck__chainflow"><template v-for="(t, i) in ROUTER_EXAMPLE" :key="t.label"><li v-if="i" aria-hidden="true" class="deck__arrow">→</li><li class="deck__box deck__box--s"><b>{{ t.label }}</b><small>{{ t.model }}</small></li></template></ol></div>
                  <p class="deck__note">Tingkat pertama mencocokkan kata kunci. Kalau tidak ada yang cocok, tingkat kedua membandingkan makna kalimat dengan contoh perintah memakai embedding. Inilah bagian agentic dari sistem.</p></div>
              </div>

              <template v-else-if="slide.key === 'model'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Tugas</th><th scope="col">Model</th><th scope="col" class="num">Unduhan</th><th scope="col">Keterangan</th></tr></thead>
                  <tbody><tr v-for="m in arsi.MODELS" :key="m[0]"><th scope="row">{{ m[0] }}</th><td><code>{{ m[1] }}</code></td><td class="num deck__val">{{ m[2] }}</td><td class="is-soft">{{ m[3] }}</td></tr></tbody></table>
                <p class="deck__note">Perbedaan dengan notebook: ringkasan di website <b>memilih kalimat inti</b>, bukan menulis ulang dengan bert2bert, karena model itu terlalu besar untuk browser. Tingkat kedua router memakai embedding, bukan zero-shot mDeBERTa yang di Eksperimen 1 lebih lambat dan kurang tepat.</p>
              </template>

              <div v-else-if="slide.key === 'demo'" class="deck__cards deck__cards--2 deck__demo">
                <a class="deck__box" href="#chatbot" target="minebrief-demo"><icon name="chat"/><h3>Chatbot</h3><p>Tanya 54 berita contoh atau unggah laporan PDF. Coba juga perintah berantai seperti “ringkas lalu terjemahkan”.</p><span>Buka Chatbot di tab lain →</span></a>
                <a class="deck__box" href="#arsitektur" target="minebrief-demo"><icon name="search"/><h3>Coba router</h3><p>Tulis perintah apa saja dan lihat alat yang dipilih router beserta urutannya.</p><span>Buka Arsitektur di tab lain →</span></a>
              </div>

              <div v-else-if="slide.key.startsWith('pustaka')" class="deck__refs"><ul v-for="(col, c) in [PAPER_LINKS[+slide.key.slice(-1) - 1].slice(0, Math.ceil(PAPER_LINKS[+slide.key.slice(-1) - 1].length / 2)), PAPER_LINKS[+slide.key.slice(-1) - 1].slice(Math.ceil(PAPER_LINKS[+slide.key.slice(-1) - 1].length / 2))]" :key="c"><li v-for="p in col" :key="p[0]">{{ p[0] }} <span v-if="p[1]">{{ p[1] }}</span></li></ul></div>
            </template>

          </div></transition>
          <footer class="deck__foot"><span>Muhammad Al farisy · MineBrief ID</span><span>{{ label }}</span></footer>
        </article>
      </div>
      <nav class="deck__bar-nav" aria-label="Kontrol presentasi">
        <button type="button" class="deck__btn" @click="close" aria-label="Tutup presentasi" title="Tutup (Esc)"><icon name="close"/><span>Tutup</span></button>
        <div class="deck__progress" aria-hidden="true"><i :style="{ width: Math.min(1, (at + 1) / MAIN.length) * 100 + '%' }"></i></div>
        <select class="deck__jump" :value="at" @change="go(+$event.target.value)" aria-label="Pilih slide"><optgroup v-for="g in GROUPS" :key="g.label" :label="g.label"><option v-for="s in g.slides" :key="s.n" :value="s.n">{{ s.n + 1 }}. {{ s.title }}</option></optgroup></select>
        <button type="button" class="deck__btn" :disabled="at === 0" @click="go(at - 1)" aria-label="Slide sebelumnya" title="Sebelumnya (←)"><span aria-hidden="true">←</span></button>
        <button type="button" class="deck__btn" :disabled="at === SLIDES.length - 1" @click="go(at + 1)" aria-label="Slide berikutnya" title="Berikutnya (→ atau spasi)"><span aria-hidden="true">→</span></button>
        <button type="button" class="deck__btn" @click="toggleFull" :aria-label="full ? 'Keluar layar penuh' : 'Layar penuh'" title="Layar penuh (F)"><icon name="full"/></button>
      </nav>
    </div>`,
}
