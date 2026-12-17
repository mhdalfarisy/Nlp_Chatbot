// Halaman Home: latar belakang, tujuan, dan manfaat penelitian. Isinya dari notebook MineBrief ID bagian A sampai D.

import { Hero } from './components.js'

const PRICES = [
  { when: '26 Jan 2026', usd: 5042, note: 'rekor saat itu' },
  { when: '11 Des 2026', usd: 3726.9, note: 'harga spot' },
].map((p) => ({ ...p, text: p.usd.toLocaleString('id-ID') }))
const CATHODE = [{ when: '2025', ton: 79848 }, { when: '2026', ton: 162662, note: 'target' }].map((p) => ({ ...p, text: p.ton.toLocaleString('id-ID') }))

const GOALS = [
  ['Menyusun korpus uji', 'Menyusun MineBrief-Bench: 48 berita tambang berlabel enam kategori, ringkasan acuan, kalimat uji istilah, dan pertanyaan uji pada laporan asli.'],
  ['Membandingkan klasifikasi', 'Membandingkan empat metode klasifikasi berita saat data berlabelnya sangat sedikit.'],
  ['Membandingkan ringkasan', 'Membandingkan bert2bert, t5-base, dan baseline kalimat pertama dengan skor ROUGE.'],
  ['Menguji tanya jawab', 'Mengukur pengaruh pencarian bagian relevan (retrieval) terhadap ketepatan jawaban dan nomor halaman pada laporan PDF.'],
  ['Menguji glosarium', 'Mengukur pengaruh glosarium istilah tambang terhadap ketepatan terjemahan.'],
  ['Membangun chatbot', 'Menyatukan semuanya dalam satu chatbot yang bisa langsung dipakai untuk berita dan laporan PDF.'],
]
const BENEFITS = [
  ['#4ADE80', 'Bagi perusahaan tambang', 'Berita dan laporan bisa dipantau lebih cepat, terutama isu harga, kebijakan hilirisasi, insiden K3, dan lingkungan.'],
  ['#FFC21A', 'Bagi analis dan investor', 'Laporan berbahasa Inggris bisa ditanya dengan bahasa Indonesia. Jawabannya disertai halaman sumber sehingga mudah diperiksa.'],
  ['#7DB3FF', 'Bagi akademik', 'Korpus uji, kode eksperimen, dan chatbotnya bisa dipakai ulang untuk penelitian NLP di bidang pertambangan.'],
]
const FIGURES = [
  ['95,8%', 'Akurasi klasifikasi', 'Embedding multilingual dengan Logistic Regression, hanya 4 contoh per kategori.'],
  ['43,8% → 62,5%', 'Jawaban benar', 'Tanya jawab laporan PDF setelah memakai pencarian bagian relevan, dan sekitar 20 kali lebih cepat.'],
  ['37% → 81,5%', 'Istilah tambang tepat', 'Terjemahan setelah memakai glosarium 29 istilah.'],
]
const SOURCES = [
  ['Investortrust (26 Januari 2026). Harga emas tembus US$5.000.', 'https://investortrust.id/international/92430/cetak-rekor-lagi-harga-emas-tembus-us-5000'],
  ['Kontan (12 Desember 2026). Harga emas dunia menguat meski dibayangi prospek kenaikan suku bunga The Fed.', 'https://investasi.kontan.co.id/news/harga-emas-dunia-menguat-meski-dibayangi-prospek-kenaikan-suku-bunga-the-fed'],
  ['AMMAN (24 Juli 2026). AMMAN copper smelter completed.', 'https://www.amman.co.id/press-release/amman-copper-smelter-completed-strengthening-indonesia-s-downstream-minerals-industry-and-value-creation'],
  ['SMM (15 Juli 2026). Amman Mineral aims to double copper cathode output in 2026.', 'https://news.metal.com/en/newscontent/104004713-indonesias-amman-mineral-aims-to-double-copper-cathode-output-in-2026'],
  ['AMMAN. Rilis kinerja 9M 2026, dokumen uji tanya jawab.', 'https://www.amman.co.id/earnings-release'],
]

export const HomeView = {
  components: { Hero },
  setup: () => ({ PRICES, CATHODE, GOALS, BENEFITS, FIGURES, SOURCES }),
  template: `
    <hero eyebrow="Penelitian · UAS Natural Language Processing" title="MineBrief ID: chatbot berita dan laporan tambang"
          text="Tanya, ringkas, terjemahkan, dan periksa risiko dari berita atau laporan PDF dengan kalimat biasa. Semua model NLP berjalan langsung di browser Anda.">
      <a class="btn" href="#chatbot">Buka chatbot</a><a class="btn btn--line btn--tall" href="#hasil">Lihat hasil uji</a>
    </hero>

    <section class="card card--stack lesson" aria-labelledby="latar">
      <header><span class="eyebrow">Latar belakang</span><h2 id="latar" class="big">Mengapa perlu asisten untuk berita dan laporan tambang?</h2></header>
      <div class="background">
        <div class="background__text">
          <p>Informasi di industri emas dan tembaga <b>datang cepat dan dari banyak arah</b>. Harga emas menembus US$5.000 per ons pada 26 Januari 2026, tetapi pada 11 Desember 2026 sudah berada di kisaran US$3.700.</p>
          <p>Kebijakan hilirisasi juga mengubah industri. AMMAN menyelesaikan smelter berkapasitas 900 ribu ton konsentrat per tahun dan menargetkan produksi katoda tembaga naik dari 79.848 ton menjadi 162.662 ton. Di sisi lain, insiden K3, pencemaran, dan konflik lahan terus perlu dipantau.</p>
          <p>Banyak informasi penting tersimpan di <b>laporan PDF yang panjang dan berbahasa Inggris</b>. Rilis kinerja AMMAN 9M 2026 saja memuat 15 halaman angka produksi, biaya, utang, dan cadangan.</p>
          <p>Model bahasa umum belum cukup. Belum ada dataset NLP terbuka berbahasa Indonesia untuk pertambangan, istilah teknisnya sering salah diterjemahkan (<b>longsor</b> menjadi <i lang="en">avalanche</i>), dan model tanya jawab hanya bisa membaca teks pendek. MineBrief ID dibangun untuk mengatasi tiga masalah itu.</p>
        </div>
        <div class="split__side">
          <figure class="box cases"><figcaption><h3>Harga emas dunia (US$ per ons)</h3></figcaption>
            <div v-for="p in PRICES" :key="p.when" class="cases__row cases__row--wide"><span>{{ p.when }}<small>{{ p.note }}</small></span><i><b :style="{ width: p.usd / 5042 * 100 + '%' }"></b></i><em>{{ p.text }}</em></div></figure>
          <figure class="box cases"><figcaption><h3>Katoda tembaga AMMAN (ton)</h3></figcaption>
            <div v-for="p in CATHODE" :key="p.when" class="cases__row cases__row--wide"><span>{{ p.when }}<small v-if="p.note">{{ p.note }}</small></span><i><b :class="{ 'is-partial': p.note }" :style="{ width: p.ton / 162662 * 100 + '%' }"></b></i><em>{{ p.text }}</em></div></figure>
        </div>
      </div>
    </section>

    <section class="block" aria-labelledby="temuan">
      <header class="block__head"><div><span class="eyebrow">Temuan utama</span><h2 id="temuan" class="big">Apa yang didapat dari pengujian?</h2></div><a href="#hasil">Lihat semua hasil</a></header>
      <div class="models reasons"><div v-for="f in FIGURES" :key="f[1]" class="box"><b>{{ f[0] }}</b><h3>{{ f[1] }}</h3><p>{{ f[2] }}</p></div></div>
    </section>

    <section class="block" aria-labelledby="tujuan">
      <header class="block__head"><div><span class="eyebrow">Tujuan penelitian</span><h2 id="tujuan" class="big">Apa yang ingin dicapai?</h2></div></header>
      <ol class="goals goals--three"><li v-for="(g, i) in GOALS" :key="g[0]" class="card card--stack"><i>{{ i + 1 }}</i><h3>{{ g[0] }}</h3><p>{{ g[1] }}</p></li></ol>
    </section>

    <section class="block" aria-labelledby="manfaat">
      <header class="block__head"><div><span class="eyebrow">Manfaat penelitian</span><h2 id="manfaat" class="big">Siapa yang terbantu?</h2></div></header>
      <div class="models benefits"><article v-for="b in BENEFITS" :key="b[1]" class="card card--stack" :style="{ borderTop: '3px solid ' + b[0] }"><h3>{{ b[1] }}</h3><p>{{ b[2] }}</p></article></div>
    </section>

    <details class="card sources"><summary>Sumber rujukan</summary>
      <ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul>
      <p class="muted">Proyek akademik, tidak berafiliasi dengan PT Amman Mineral Internasional Tbk.</p></details>`,
}
