// Halaman Hasil Uji: empat eksperimen dari notebook, analisis kesalahan, kesimpulan, dan pengujian model versi website.

import { ANSWERS, CATEGORIES, CONFUSION, F1, NEXT, QA_ERRORS, RANGES, SUMMARY_SAMPLE, TERM_ERRORS } from './analisis.js'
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
    ANSWERS, CATEGORIES, CONFUSION, F1, NEXT, QA_ERRORS, RANGES, SUMMARY_SAMPLE, TERM_ERRORS,
    CLASSIFY, SUMMARY, QA, TRANSLATIONS, SITE, decimal, percent,
    classify: CLASSIFY.map((c) => ({ name: c.name, value: c.f1, text: decimal(c.f1, 3) })),
    summary: SUMMARY.map((s) => ({ name: s.name, value: s.rl, text: decimal(s.rl, 3) })),
    answers: QA.map((q) => ({ name: q.name, value: q.answer, text: percent(q.answer, 1) })),
    glossary: GLOSSARY_RESULT.map((g) => ({ name: g.name, value: g.right / g.total, text: percent(g.right / g.total, 1) })),
  }),
  template: `
    <hero eyebrow="Hasil uji · 4 eksperimen" title="Seberapa baik MineBrief bekerja?"
          text="Empat eksperimen dari notebook penelitian, pemeriksaan jawaban yang salah, dan kesimpulannya.">
      <div class="figure"><b>48</b><span>berita uji buatan</span></div><div class="figure"><b>16</b><span>soal laporan PDF</span></div><div class="figure"><b>27</b><span>istilah tambang</span></div>
    </hero>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 1 · Klasifikasi</span><h2 class="big">Embedding paling tinggi dengan empat contoh per kategori</h2></header>
      <h3>Macro-F1 pada 24 berita uji</h3><bars :items="classify"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Data latih</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Waktu di CPU</th></tr></thead>
        <tbody><tr v-for="(c, i) in CLASSIFY" :key="c.name" :class="{ 'is-best': !i }"><th scope="row">{{ c.name }}</th><td class="num">{{ c.train }}</td><td class="num">{{ percent(c.acc, 1) }}</td><td class="num">{{ decimal(c.sec, 1) }} detik</td></tr></tbody></table></div>
      <p class="finding"><b>Embedding yang sudah terlatih ditambah pengklasifikasi sederhana</b> mendapat skor tertinggi pada data uji ini. IndoBERT lebih rendah, kemungkinan karena 24 contoh terlalu sedikit untuk melatih ulang model besar.</p>
      <div class="compare"><table class="heat"><caption><h3>F1 tiap kategori</h3></caption><thead><tr><th scope="col">Metode</th><th v-for="c in CATEGORIES" :key="c" scope="col">{{ c }}</th></tr></thead>
        <tbody><tr v-for="m in F1" :key="m[0]"><th scope="row">{{ m[0] }}</th><td v-for="(v, i) in m[1]" :key="i" :style="{ background: 'rgb(255 194 26 / ' + v * .22 + ')' }">{{ decimal(v, 2) }}</td></tr></tbody></table></div>
      <p class="finding">Zero-shot <b>tidak mengenali satu pun</b> berita Lingkungan-Sosial (F1 0) dan lemah di Korporasi (0,40). Tanpa contoh, label yang maknanya berdekatan mudah tertukar.</p>
      <div class="compare"><table class="heat"><caption><h3>Confusion matrix: Embedding + LogReg</h3><p class="muted">Baris adalah kategori sebenarnya, kolom adalah tebakan model.</p></caption><thead><tr><th scope="col">Sebenarnya</th><th v-for="c in CATEGORIES" :key="c" scope="col">{{ c }}</th></tr></thead>
        <tbody><tr v-for="(r, i) in CONFUSION" :key="i"><th scope="row">{{ CATEGORIES[i] }}</th><td v-for="(v, k) in r" :key="k" :class="{ 'is-zero': !v, 'is-miss': v && i !== k }" :style="{ background: v && i === k ? 'rgb(74 222 128 / ' + v * .07 + ')' : null }">{{ v }}</td></tr></tbody></table></div>
      <p class="finding"><b>Satu-satunya yang salah:</b> "Produksi emas triwulan ketiga turun akibat perbaikan pabrik" ditebak Harga & Pasar. Kata "emas", "turun", dan "ons" juga sering muncul di berita harga.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 2 · Ringkasan</span><h2 class="big">bert2bert sedikit lebih tinggi dari kalimat pertama</h2></header>
      <h3>ROUGE-L pada 12 berita</h3><bars :items="summary"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Model</th><th scope="col" class="num">ROUGE-1</th><th scope="col" class="num">ROUGE-2</th><th scope="col" class="num">ROUGE-L</th><th scope="col" class="num">Waktu per berita</th></tr></thead>
        <tbody><tr v-for="(s, i) in SUMMARY" :key="s.name" :class="{ 'is-best': !i }"><th scope="row">{{ s.name }}</th><td class="num">{{ decimal(s.r1, 3) }}</td><td class="num">{{ decimal(s.r2, 3) }}</td><td class="num">{{ decimal(s.rl, 3) }}</td><td class="num">{{ decimal(s.sec, 1) }} detik</td></tr></tbody></table></div>
      <p class="finding">Kalimat pertama berita biasanya sudah memuat intinya, jadi baseline sederhana pun sulit dilampaui.</p>
      <div class="compare"><table><caption><h3>Contoh: "Produksi konsentrat Bukit Seruni naik 18 persen"</h3></caption><tbody><tr v-for="s in SUMMARY_SAMPLE" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="is-soft">{{ s[1] }}</td></tr></tbody></table></div>
      <p class="finding">Pada contoh ini bert2bert <b>hanya menyalin kalimat pertama</b>, padahal modelnya dirancang untuk menulis ulang. t5-base menambah penyebab kenaikannya, tetapi ringkasannya jadi lebih panjang. Keduanya tidak menyebut recovery rate.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 3 · Tanya jawab laporan PDF</span><h2 class="big">Mencari bagian relevan dulu membuat jawaban lebih tepat dan cepat</h2></header>
      <h3>Jawaban benar dari 16 pertanyaan</h3><bars :items="answers"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Halaman benar</th><th scope="col" class="num">Waktu per soal</th></tr></thead>
        <tbody><tr v-for="(q, i) in QA" :key="q.name" :class="{ 'is-best': !i }"><th scope="row">{{ q.name }}</th><td class="num">{{ percent(q.page, 1) }}</td><td class="num">{{ decimal(q.sec, 1) }} detik</td></tr></tbody></table></div>
      <p class="finding">Pertanyaan berbahasa Indonesia bisa menemukan bagian laporan yang <b>berbahasa Inggris</b>. Waktunya juga sekitar 20 kali lebih singkat, karena model hanya membaca tiga potongan.</p>
      <div class="compare"><table><caption><h3>Enam soal yang dinilai salah, diperiksa satu per satu</h3></caption><thead><tr><th scope="col">Yang ditanya</th><th scope="col">Jawaban model</th><th scope="col">Seharusnya</th><th scope="col">Sebabnya</th></tr></thead>
        <tbody><tr v-for="e in QA_ERRORS" :key="e[0]"><th scope="row">{{ e[0] }}</th><td :class="e[4] ? 'is-ok' : 'is-bad'">{{ e[1] }}</td><td>{{ e[2] }}</td><td class="is-soft">{{ e[3] }}</td></tr></tbody></table></div>
      <p class="finding"><b>Penilaian otomatisnya terlalu ketat.</b> Kalau diperiksa manual, cara dengan pencarian benar <b>11 dari 16</b> dan tanpa pencarian <b>9 dari 16</b>. Tanpa pencarian, model menjawab buyback "IDR1.0tn", yang juga tertulis di laporan, tetapi kunci jawabannya hanya menerima nilai dolar. Jadi selisih yang sebenarnya lebih kecil daripada skor otomatis.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Eksperimen 4 · Glosarium</span><h2 class="big">29 istilah menggandakan ketepatan terjemahan</h2></header>
      <h3>Istilah tambang yang diterjemahkan dengan tepat</h3><bars :items="glossary"/>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Kalimat asli</th><th scope="col">Tanpa glosarium</th><th scope="col">Dengan glosarium</th></tr></thead>
        <tbody><tr v-for="t in TRANSLATIONS" :key="t[0]"><td>{{ t[0] }}</td><td lang="en">{{ t[1] }}</td><td lang="en">{{ t[2] }}</td></tr></tbody></table></div>
      <div class="compare"><table><caption><h3>Istilah yang masih gagal walaupun ada glosarium</h3></caption><thead><tr><th scope="col">Istilah</th><th scope="col">Hasil</th><th scope="col">Seharusnya</th><th scope="col">Sebabnya</th></tr></thead>
        <tbody><tr v-for="e in TERM_ERRORS" :key="e[0]"><th scope="row">{{ e[0] }}</th><td lang="en">{{ e[1] }}</td><td lang="en">{{ e[2] }}</td><td class="is-soft">{{ e[3] }}</td></tr></tbody></table></div>
      <p class="finding">Yang dinilai <b>hanya istilahnya, bukan kelancaran kalimat</b>. Misalnya "The golden tarif royalty goes up" tetap dianggap benar karena memuat kata royalty. Semua istilah uji juga sudah ada di glosarium, jadi hasil untuk istilah baru bisa lebih rendah.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Ketelitian hasil</span><h2 class="big">Seberapa yakin kita dengan angka ini?</h2></header>
      <p class="finding">Data ujinya sedikit, jadi skor yang sebenarnya bisa lebih tinggi atau lebih rendah. Garis kuning adalah <b>rentang kepercayaan 95%</b> dan titik putih adalah skor yang didapat.</p>
      <ul class="ranges"><li v-for="r in RANGES" :key="r[0]"><span>{{ r[0] }}<small>{{ r[1] }} benar</small></span><i><u :style="{ left: r[3] + '%', width: r[4] - r[3] + '%' }"></u><b :style="{ left: r[2] + '%' }"></b></i><em>{{ decimal(r[3], 0) }} sampai {{ decimal(r[4], 0) }}%</em></li></ul>
      <ul class="points"><li><b>Klasifikasi:</b> embedding dan TF-IDF belum bisa dibedakan, karena hanya selisih satu berita (p = 1). Embedding jelas di atas zero-shot (p paling besar 0,04).</li><li><b>Tanya jawab:</b> tiga soal membaik dan tidak ada yang memburuk, tetapi 16 soal belum cukup untuk membuktikannya (p = 0,25).</li><li><b>Glosarium:</b> 10 kalimat membaik, 10 tetap, dan tidak ada yang memburuk. Perbedaannya nyata untuk istilah di glosarium (p = 0,002).</li></ul>
      <p class="muted">Dihitung dari hasil eksperimen yang sama: rentang Wilson, uji McNemar eksak untuk klasifikasi dan tanya jawab, dan uji tanda untuk glosarium. Nilai p di bawah 0,05 biasanya dianggap nyata. Ringkasan tidak diuji karena yang tersimpan hanya rata-ratanya.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Versi website</span><h2 class="big">Model dikecilkan agar bisa jalan di browser</h2></header>
      <p class="finding">Kosakata model dipangkas ke bahasa Indonesia dan Inggris, lalu bobotnya disimpan dalam 8 bit. Model tanya jawab menyusut dari <b>1.110 MB menjadi 115 MB</b>, dan model pencarian dari <b>471 MB menjadi 36 MB</b>.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Pengujian</th><th scope="col" class="num">Model asli</th><th scope="col" class="num">Versi website</th></tr></thead>
        <tbody><tr v-for="s in SITE" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="num">{{ s[1] }}</td><td class="num">{{ s[2] }}</td></tr></tbody></table></div>
      <p class="muted">Ringkasan di website memilih kalimat inti dari dokumen, sedangkan model asli (bert2bert) menulis kalimat baru. Batas keyakinan jawaban disetel dengan soal berita yang sama, jadi dua baris terakhir bisa lebih baik daripada pemakaian nyata.</p></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Keterbatasan</span><h2 class="big">Yang perlu diingat saat membaca hasil ini</h2></header>
      <ul class="points"><li>Data ujinya kecil dan beritanya dibuat khusus untuk penelitian. Nama perusahaan dan angkanya fiktif.</li><li>Tanya jawab hanya mengambil kalimat yang ada di dokumen, tidak menyimpulkan sendiri.</li><li>Tabel keuangan di PDF belum dibaca sebagai tabel.</li><li>Radar risiko berdasarkan kata kunci, jadi bisa salah membaca konteks.</li><li>Tanya jawab baru diuji pada satu laporan dari satu perusahaan.</li></ul></section>

    <section class="block" aria-labelledby="kesimpulan"><header class="block__head"><div><span class="eyebrow">Kesimpulan</span><h2 id="kesimpulan" class="big">Jawaban untuk rumusan masalah</h2></div><a href="#home">Lihat rumusan masalah</a></header>
      <ul class="papers answers"><li v-for="a in ANSWERS" :key="a[0]"><span><b>{{ a[0] }}</b><small>{{ a[1] }}</small></span><p>{{ a[2] }}</p></li></ul></section>

    <section class="card card--stack lesson"><header><span class="eyebrow">Saran</span><h2 class="big">Langkah penelitian berikutnya</h2></header>
      <ol class="points points--number"><li v-for="n in NEXT" :key="n">{{ n }}</li></ol></section>`,
}
