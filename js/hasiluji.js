// Halaman Hasil Uji: empat eksperimen dari notebook dan pengujian model versi website.

import { Hero, decimal, percent } from './components.js'
import { CLASSIFY, GLOSSARY_RESULT, QA, SUMMARY, TRANSLATIONS } from './data.js'
import { SITE } from './uji-website.js'

const Bars = {
  props: { items: Array },
  template: '<ul class="hbars"><li v-for="(b, i) in items" :key="b.name" :class="{ \'is-best\': i === 0 }"><span>{{ b.name }}</span><i><b :style="{ width: b.value * 100 + \'%\' }"></b></i><em>{{ b.text }}</em></li></ul>',
}

export const ResultsView = {
  components: { Bars, Hero },
  setup: () => ({
    CLASSIFY, SUMMARY, QA, TRANSLATIONS, SITE, decimal, percent,
    classify: CLASSIFY.map((c) => ({ name: c.name, value: c.f1, text: decimal(c.f1, 3) })),
    summary: SUMMARY.map((s) => ({ name: s.name, value: s.rl, text: decimal(s.rl, 3) })),
    answers: QA.map((q) => ({ name: q.name, value: q.answer, text: percent(q.answer, 1) })),
    glossary: GLOSSARY_RESULT.map((g) => ({ name: g.name, value: g.right / g.total, text: percent(g.right / g.total, 1) })),
  }),
  template: `
    <hero eyebrow="Hasil uji · 4 eksperimen" title="Seberapa baik MineBrief bekerja?"
          text="Empat eksperimen dari notebook penelitian, ditambah pengujian model versi kecil yang dipakai website ini.">
      <div class="figure"><b>48</b><span>berita uji buatan</span></div><div class="figure"><b>16</b><span>soal laporan PDF</span></div><div class="figure"><b>27</b><span>istilah tambang</span></div>
    </hero>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 1 · Klasifikasi</span><h2 class="big">Empat contoh per kategori sudah cukup</h2></header>
      <h3>Macro-F1 pada 24 berita uji</h3><bars :items="classify"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Data latih</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Waktu di CPU</th></tr></thead>
        <tbody><tr v-for="(c, i) in CLASSIFY" :key="c.name" :class="{ 'is-best': !i }"><th scope="row">{{ c.name }}</th><td class="num">{{ c.train }}</td><td class="num">{{ percent(c.acc, 1) }}</td><td class="num">{{ decimal(c.sec, 1) }} detik</td></tr></tbody></table></div>
      <p class="finding"><b>Embedding yang sudah terlatih ditambah pengklasifikasi sederhana</b> mengalahkan fine-tuning IndoBERT, karena 24 contoh terlalu sedikit untuk melatih ulang model besar. Hanya 1 dari 24 berita uji yang salah.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 2 · Ringkasan</span><h2 class="big">bert2bert terbaik, tetapi selisihnya tipis</h2></header>
      <h3>ROUGE-L pada 12 berita</h3><bars :items="summary"/>
      <p class="finding">Kalimat pertama berita biasanya sudah memuat inti berita, jadi baseline sederhana pun sulit dikalahkan. <b>bert2bert</b> perlu {{ decimal(5.41, 1) }} detik per berita, t5-base {{ decimal(9.43, 1) }} detik.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 3 · Tanya jawab laporan PDF</span><h2 class="big">Mencari bagian relevan dulu membuat jawaban lebih tepat dan cepat</h2></header>
      <h3>Jawaban benar dari 16 pertanyaan</h3><bars :items="answers"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Halaman benar</th><th scope="col" class="num">Waktu per soal</th></tr></thead>
        <tbody><tr v-for="(q, i) in QA" :key="q.name" :class="{ 'is-best': !i }"><th scope="row">{{ q.name }}</th><td class="num">{{ percent(q.page, 1) }}</td><td class="num">{{ decimal(q.sec, 1) }} detik</td></tr></tbody></table></div>
      <p class="finding">Pertanyaan berbahasa Indonesia bisa menemukan bagian laporan yang <b>berbahasa Inggris</b>. Kesalahan terbanyak terjadi saat jawabannya muncul di banyak halaman, atau angkanya bersebelahan dengan angka lain di tabel.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 4 · Glosarium</span><h2 class="big">29 istilah menggandakan ketepatan terjemahan</h2></header>
      <h3>Istilah tambang yang diterjemahkan dengan tepat</h3><bars :items="glossary"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Kalimat asli</th><th scope="col">Tanpa glosarium</th><th scope="col">Dengan glosarium</th></tr></thead>
        <tbody><tr v-for="t in TRANSLATIONS" :key="t[0]"><td>{{ t[0] }}</td><td lang="en">{{ t[1] }}</td><td lang="en">{{ t[2] }}</td></tr></tbody></table></div></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Versi website</span><h2 class="big">Model dikecilkan agar bisa jalan di browser</h2></header>
      <p class="finding">Kosakata model dipangkas ke bahasa Indonesia dan Inggris, lalu bobotnya disimpan dalam 8 bit. Model tanya jawab menyusut dari <b>1.110 MB menjadi 115 MB</b>, dan model pencarian dari <b>471 MB menjadi 36 MB</b>.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Pengujian</th><th scope="col" class="num">Model asli</th><th scope="col" class="num">Versi website</th></tr></thead>
        <tbody><tr v-for="s in SITE" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="num">{{ s[1] }}</td><td class="num">{{ s[2] }}</td></tr></tbody></table></div>
      <p class="muted">Ringkasan di website memilih kalimat inti dari dokumen, sedangkan model asli (bert2bert) menulis kalimat baru. Batas keyakinan jawaban disetel dengan soal berita yang sama, jadi dua baris terakhir bisa lebih baik daripada pemakaian nyata.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Keterbatasan</span><h2 class="big">Yang perlu diingat saat membaca hasil ini</h2></header>
      <ul class="points"><li>Data ujinya kecil dan beritanya dibuat khusus untuk penelitian. Nama perusahaan dan angkanya fiktif.</li><li>Tanya jawab hanya mengambil kalimat yang ada di dokumen, tidak menyimpulkan sendiri.</li><li>Tabel keuangan di PDF belum dibaca sebagai tabel.</li><li>Radar risiko berdasarkan kata kunci, jadi bisa salah membaca konteks.</li></ul></section>`,
}
