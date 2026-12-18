// Halaman Home: latar belakang, tujuan, dan manfaat penelitian. Isinya dari notebook MineBrief ID bagian A sampai D.

import { Hero } from './components.js'
import { DOMAIN_REFS, Refs } from './pustaka.js'

export const PRICES = [
  { when: '26 Jan 2026', usd: 5042, note: 'rekor saat itu' },
  { when: '11 Des 2026', usd: 3726.9, note: 'harga spot' },
].map((p) => ({ ...p, text: p.usd.toLocaleString('id-ID') }))
export const CATHODE = [{ when: '2025', ton: 79848 }, { when: '2026', ton: 162662, note: 'target' }].map((p) => ({ ...p, text: p.ton.toLocaleString('id-ID') }))

export const QUESTIONS = [
  ['RQ1', 'Klasifikasi', 'Metode apa yang paling cocok untuk mengelompokkan berita tambang berbahasa Indonesia ketika data berlabelnya sangat sedikit?'],
  ['RQ2', 'Ringkasan', 'Seberapa baik model ringkasan berita umum dipakai untuk berita tambang, dibandingkan dengan sekadar mengambil kalimat pertama?'],
  ['RQ3', 'Tanya jawab laporan', 'Apakah mencari bagian yang relevan lebih dulu membuat jawaban dan nomor halamannya lebih tepat pada laporan PDF berbahasa Inggris?'],
  ['RQ4', 'Terjemahan istilah', 'Apakah glosarium istilah pertambangan memperbaiki terjemahan istilah teknis dari bahasa Indonesia ke bahasa Inggris?'],
  ['RQ5', 'Sistem', 'Bagaimana menggabungkan semua kemampuan itu menjadi satu chatbot yang bisa langsung dipakai?'],
]
// Semua isi kolom hasil diambil dari abstrak jurnalnya: [penulis, terbitan, topik, hasil, kaitan, tautan]
export const PAPERS = [
  ['Pothina & Ganguli, 2022', 'Knowledge', 'Laporan kecelakaan tambang', 'Narasi kecelakaan tambang di Amerika Serikat bisa dikelompokkan otomatis dengan NLP. Pengelompokan ini berpengaruh pada strategi keselamatan.', 'Dasar untuk kategori K3 dan radar risiko.', 'https://doi.org/10.3390/knowledge2030021'],
  ['Ricketts dkk., 2023', 'Safety', 'Laporan kejadian keselamatan', 'Tinjauan pustaka: NLP dipakai untuk mengelompokkan dan mencari laporan kejadian. Penulisnya menilai dataset bertema keselamatan masih dibutuhkan.', 'Alasan menyusun korpus uji sendiri.', 'https://doi.org/10.3390/safety9020022'],
  ['Iaroshev dkk., 2024', 'Applied Sciences', 'Laporan keuangan bank', 'Tanya jawab laporan keuangan dengan RAG. Pertanyaan tentang angka mendapat nilai lebih rendah daripada pertanyaan deskriptif.', 'Tugasnya mirip dengan laporan AMMAN, dan soal angka juga sulit di sini.', 'https://doi.org/10.3390/app14209318'],
  ['Elcholiqi & Musdholifah, 2020', 'IJCCS', 'Chatbot bank berbahasa Indonesia', 'Mencocokkan pertanyaan dengan cosine similarity. Jawabannya dinilai 84% sesuai oleh 10 pengguna.', 'Cara mengukur kemiripannya sama, tetapi di sini memakai embedding.', 'https://doi.org/10.22146/ijccs.41289'],
  ['Alruqi & Alzahrani, 2023', 'AI', 'Chatbot berbahasa Arab', 'Transformer dan tanya jawab ekstraktif bisa memberi jawaban yang lebih tepat dan sesuai konteks.', 'Pendekatan tanya jawabnya sama, yaitu ekstraktif.', 'https://doi.org/10.3390/ai4030035'],
  ['Koto dkk., 2020', 'AACL-IJCNLP', 'Ringkasan berita Indonesia', 'Dataset Liputan6 berisi 215.827 pasang berita dan ringkasan. Penulisnya juga menunjukkan kelemahan skor ROUGE.', 'Pembanding untuk Eksperimen 2 dan cara membaca ROUGE.', 'https://doi.org/10.18653/v1/2020.aacl-main.60'],
  ['Wilie dkk., 2020', 'AACL-IJCNLP', 'Model bahasa Indonesia', 'IndoNLU menyediakan 12 tugas uji dan model IndoBERT.', 'IndoBERT dipakai sebagai pembanding di Eksperimen 1.', 'https://doi.org/10.18653/v1/2020.aacl-main.85'],
]

export const GOALS = [
  ['Menyusun korpus uji', 'Menyusun MineBrief-Bench: 48 berita tambang berlabel enam kategori, ringkasan acuan, kalimat uji istilah, dan pertanyaan uji pada laporan asli.'],
  ['Membandingkan klasifikasi', 'Membandingkan empat metode klasifikasi berita saat data berlabelnya sangat sedikit.'],
  ['Membandingkan ringkasan', 'Membandingkan bert2bert, t5-base, dan baseline kalimat pertama dengan skor ROUGE.'],
  ['Menguji tanya jawab', 'Mengukur pengaruh pencarian bagian relevan (retrieval) terhadap ketepatan jawaban dan nomor halaman pada laporan PDF.'],
  ['Menguji glosarium', 'Mengukur pengaruh glosarium istilah tambang terhadap ketepatan terjemahan.'],
  ['Membangun chatbot', 'Menyatukan semuanya dalam satu chatbot yang bisa langsung dipakai untuk berita dan laporan PDF.'],
]
export const BENEFITS = [
  ['#4ADE80', 'Bagi perusahaan tambang', 'Berita dan laporan bisa dipantau lebih cepat, terutama isu harga, kebijakan hilirisasi, insiden K3, dan lingkungan.'],
  ['#FFC21A', 'Bagi analis dan investor', 'Laporan berbahasa Inggris bisa ditanya dengan bahasa Indonesia. Jawabannya disertai halaman sumber sehingga mudah diperiksa.'],
  ['#7DB3FF', 'Bagi akademik', 'Korpus uji, kode eksperimen, dan chatbotnya bisa dipakai ulang untuk penelitian NLP di bidang pertambangan.'],
]
export const FIGURES = [
  ['95,8%', 'Akurasi klasifikasi', '23 dari 24 berita uji benar, dengan empat contoh per kategori.'],
  ['43,8% → 62,5%', 'Jawaban benar', 'Dari 7 menjadi 10 dari 16 soal laporan PDF setelah memakai pencarian, dan sekitar 20 kali lebih cepat.'],
  ['37% → 81,5%', 'Istilah tambang tepat', 'Terjemahan setelah memakai glosarium 29 istilah.'],
]
export const SOURCES = [
  ['Investortrust (26 Januari 2026). Harga emas tembus US$5.000.', 'https://investortrust.id/international/92430/cetak-rekor-lagi-harga-emas-tembus-us-5000'],
  ['Kontan (12 Desember 2026). Harga emas dunia menguat meski dibayangi prospek kenaikan suku bunga The Fed.', 'https://investasi.kontan.co.id/news/harga-emas-dunia-menguat-meski-dibayangi-prospek-kenaikan-suku-bunga-the-fed'],
  ['AMMAN (24 Juli 2026). AMMAN copper smelter completed.', 'https://www.amman.co.id/press-release/amman-copper-smelter-completed-strengthening-indonesia-s-downstream-minerals-industry-and-value-creation'],
  ['SMM (15 Juli 2026). Amman Mineral aims to double copper cathode output in 2026.', 'https://news.metal.com/en/newscontent/104004713-indonesias-amman-mineral-aims-to-double-copper-cathode-output-in-2026'],
  ['AMMAN. Rilis kinerja 9M 2026, dokumen uji tanya jawab.', 'https://www.amman.co.id/earnings-release'],
]

export const HomeView = {
  components: { Hero, Refs },
  setup: () => ({ QUESTIONS, PAPERS, DOMAIN_REFS, PRICES, CATHODE, GOALS, BENEFITS, FIGURES, SOURCES }),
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
          <p>Model bahasa umum belum cukup. Sejauh penelusuran penelitian ini, belum ditemukan dataset NLP terbuka berbahasa Indonesia khusus pertambangan. Istilah teknisnya sering salah diterjemahkan (<b>longsor</b> menjadi <i lang="en">avalanche</i>), dan model tanya jawab hanya bisa membaca teks pendek. MineBrief ID dibangun untuk mengatasi tiga masalah itu.</p>
        </div>
        <div class="split__side">
          <figure class="box cases"><figcaption><h3>Harga emas dunia (US$ per ons)</h3></figcaption>
            <div v-for="p in PRICES" :key="p.when" class="cases__row cases__row--wide"><span>{{ p.when }}<small>{{ p.note }}</small></span><i><b :style="{ width: p.usd / 5042 * 100 + '%' }"></b></i><em>{{ p.text }}</em></div></figure>
          <figure class="box cases"><figcaption><h3>Katoda tembaga AMMAN (ton)</h3></figcaption>
            <div v-for="p in CATHODE" :key="p.when" class="cases__row cases__row--wide"><span>{{ p.when }}<small v-if="p.note">{{ p.note }}</small></span><i><b :class="{ 'is-partial': p.note }" :style="{ width: p.ton / 162662 * 100 + '%' }"></b></i><em>{{ p.text }}</em></div></figure>
        </div>
      </div>
    </section>

    <section class="block" aria-labelledby="masalah">
      <header class="block__head"><div><span class="eyebrow">Rumusan masalah</span><h2 id="masalah" class="big">Lima pertanyaan penelitian</h2></div><a href="#hasil">Lihat jawabannya</a></header>
      <ul class="papers answers"><li v-for="q in QUESTIONS" :key="q[0]"><span><b>{{ q[0] }} · {{ q[1] }}</b></span><p>{{ q[2] }}</p></li></ul>
    </section>

    <section class="card card--stack lesson" aria-labelledby="jurnal">
      <header><span class="eyebrow">Penelitian terdahulu</span><h2 id="jurnal" class="big">Jurnal yang mendasari penelitian ini</h2></header>
      <ul class="papers papers--four"><li v-for="p in PAPERS" :key="p[0]"><span><a :href="p[5]" target="_blank" rel="noopener">{{ p[0] }}</a><small>{{ p[1] }}</small></span><em>{{ p[2] }}</em><p>{{ p[3] }}</p><p class="papers__link">{{ p[4] }}</p></li></ul>
      <p class="finding"><b>Posisi penelitian ini:</b> jurnal di atas masing-masing membahas satu tugas atau bidang lain. MineBrief ID menggabungkan klasifikasi, ringkasan, terjemahan, dan tanya jawab untuk <b>berita tambang berbahasa Indonesia</b> dan <b>laporan berbahasa Inggris</b>, lalu menjalankannya di browser tanpa server.</p>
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

    <refs title="Daftar pustaka jurnal" :items="DOMAIN_REFS"><p class="muted">Jurnal tentang teori dan model ada di halaman <a href="#teori">Teori NLP</a>.</p></refs>
    <details class="card sources"><summary>Sumber berita dan data perusahaan ({{ SOURCES.length }})</summary>
      <ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul>
      <p class="muted">Proyek akademik, tidak berafiliasi dengan PT Amman Mineral Internasional Tbk.</p></details>`,
}
