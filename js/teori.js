// Halaman Teori NLP: token, embedding, Transformer, dan cara kerja tiap tugas. Angka contohnya keluaran asli model di website ini.

import { reactive } from '../vendor/vue.js'
import { Hero, decimal } from './components.js'
import { dot, embed, models } from './engine.js'
import { MAP_CATEGORIES, MAP_POINTS } from './peta-makna.js'
import { METHOD_REFS, Refs } from './pustaka.js'

export const STEPS = [
  ['Token', 'Teks dipecah', 'Kalimat dipecah menjadi potongan kata, lalu tiap potongan diganti nomor.'],
  ['Embedding', 'Nomor jadi makna', 'Tiap token diubah menjadi deretan angka yang mewakili maknanya.'],
  ['Transformer', 'Membaca konteks', 'Attention membuat tiap token memperhatikan token lain di kalimat yang sama.'],
  ['Tugas', 'Menghasilkan jawaban', 'Lapisan akhir mengubah angka itu menjadi kategori, jawaban, atau terjemahan.'],
]
export const TOKENS = [
  ['Produksi emas naik', [['Produk', 11384], ['si', 154], ['emas', 7171], ['naik', 10089]]],
  ['Nisbah pengupasan turun', [['Nis', 9767], ['bah', 5306], ['pengu', 17118], ['pas', 1742], ['an', 58], ['turun', 8494]]],
  ['hilirisasi', [['hili', 11564], ['r', 38], ['isasi', 10745]]],
]
export const SIMILAR = [
  ['Gold output increased this year', 0.904, 'Arti sama, bahasa berbeda'],
  ['Hasil tambang emas bertambah', 0.842, 'Arti mirip, kata berbeda'],
  ['Pekerja tertimpa longsor di tambang', 0.137, 'Sama-sama tambang, topik berbeda'],
  ['Harga saham perusahaan turun', -0.123, 'Topik berbeda'],
]
export const QKV = [
  ['Query (Q)', 'Apa yang sedang dicari oleh token ini.'],
  ['Key (K)', 'Apa yang ditawarkan oleh token lain.'],
  ['Value (V)', 'Isi informasi yang diambil kalau Query dan Key cocok.'],
]
export const SIZES = [
  ['MiniLM multilingual', 'Encoder', '12', '12', '384', 'Pencarian, klasifikasi, ringkasan'],
  ['XLM-RoBERTa base', 'Encoder', '12', '12', '768', 'Tanya jawab'],
  ['opus-mt (Marian)', 'Encoder dan decoder', '6 + 6', '8', '512', 'Terjemahan'],
]
export const CLASSIFIERS = [
  ['TF-IDF + Logistic Regression', 'Menghitung kata dan pasangan kata yang khas di tiap berita. Cepat, tetapi tidak paham sinonim atau bahasa lain.'],
  ['Embedding + Logistic Regression', 'Berita diubah menjadi 384 angka oleh model yang sudah terlatih. Yang dilatih hanya pengklasifikasi kecil di atasnya.'],
  ['IndoBERT fine-tuning', 'Seluruh bobot model ikut dilatih ulang. Cocok kalau datanya banyak, rawan overfitting kalau hanya 24 berita.'],
  ['Zero-shot mDeBERTa', 'Tanpa data latih. Model menilai apakah pernyataan tentang suatu kategori sesuai dengan isi berita.'],
]
// Pertanyaan contoh dijalankan di website: potongan terbaik, kemiripan makna, skor gabungan, jawaban, keyakinan.
export const RETRIEVED = [
  ['Produksi emas triwulan ketiga turun akibat perbaikan pabrik', 0.619, 0.976, '11 hari', 0.51],
  ['Pabrik pengolahan baru mulai beroperasi, kapasitas naik dua kali lipat', 0.617, 0.681, 'enam minggu', 0.156],
  ['Inspektur tambang temukan pelanggaran prosedur peledakan', 0.553, 0.643, '14 hari', 0.206],
]
export const SPAN = [['berlangsung', 0.021, 0.001], ['selama', 0.114, 0.001], ['11', 0.808, 0.006], ['hari', 0.002, 0.884], ['.', 0, 0.051]]
export const RAG = [
  ['Mencari potongan dokumen dulu', 'Ya', 'Ya'],
  ['Cara menjawab', 'Menyalin potongan kalimat asli', 'Menulis kalimat baru'],
  ['Risiko mengarang jawaban', 'Rendah karena hanya menyalin, tetapi bisa salah ambil', 'Ada, jadi perlu diperiksa'],
  ['Menyimpulkan dari beberapa bagian', 'Tidak bisa', 'Bisa'],
  ['Ukuran model', '115 MB, muat di browser', 'Umumnya jauh lebih besar'],
]
export const GLOSSARY = [
  ['NLP', 'Natural Language Processing, cabang AI yang mengolah bahasa manusia.'],
  ['Token', 'Potongan teks terkecil yang dibaca model, bisa satu kata atau sebagian kata.'],
  ['Embedding', 'Deretan angka yang mewakili makna sebuah token, kalimat, atau dokumen.'],
  ['Encoder', 'Bagian model yang membaca dan memahami teks.'],
  ['Decoder', 'Bagian model yang menulis teks, satu token setiap langkah.'],
  ['Attention', 'Cara model memberi bobot lebih pada token yang berkaitan.'],
  ['Pre-training', 'Pelatihan awal dengan teks sangat banyak, sebelum dipakai untuk tugas tertentu.'],
  ['Fine-tuning', 'Melatih ulang model yang sudah jadi dengan data tugas tertentu.'],
  ['Few-shot', 'Belajar dari sedikit contoh. Di sini empat berita per kategori.'],
  ['Zero-shot', 'Mengerjakan tugas tanpa contoh berlabel sama sekali.'],
  ['Retrieval', 'Mencari bagian dokumen yang paling relevan sebelum menjawab.'],
  ['Passage', 'Potongan dokumen, di sini sekitar 110 kata.'],
  ['Korpus', 'Kumpulan teks yang dipakai untuk melatih atau menguji.'],
  ['Baseline', 'Cara sederhana yang dipakai sebagai pembanding.'],
  ['Kuantisasi', 'Menyimpan bobot model dalam angka yang lebih kecil, misalnya 8 bit, supaya ukurannya berkurang.'],
]

// Peta 2 dimensi: satu panel per kategori, supaya sebarannya terbaca tanpa enam warna yang bertumpuk.
const px = (x) => 8 + (x + 0.6) / 1.16 * 184, py = (y) => 8 + (0.42 - y) / 0.97 * 144
export const PANELS = MAP_CATEGORIES.map((name, c) => ({ name, dots: MAP_POINTS.map(([k, x, y, title]) => ({ x: px(x), y: py(y), title, on: k === c })).sort((a, b) => a.on - b.on) }))

export const TheoryView = {
  components: { Hero, Refs },
  setup() {
    const pair = reactive({ a: 'Harga tembaga turun tajam', b: 'Copper prices fell sharply', score: null, busy: false, error: '' })
    async function compare() {
      if (pair.busy || !pair.a.trim() || !pair.b.trim()) return
      Object.assign(pair, { busy: true, error: '', score: null })
      try {
        const [a, b] = await embed([pair.a, pair.b])
        pair.score = dot(a, b)
      } catch (e) { pair.error = e.message }
      pair.busy = false
    }
    return { STEPS, TOKENS, SIMILAR, QKV, SIZES, CLASSIFIERS, RETRIEVED, SPAN, RAG, GLOSSARY, PANELS, METHOD_REFS, decimal, pair, compare, models }
  },
  template: `
    <hero eyebrow="Teori NLP" title="Bagaimana komputer membaca kalimat?" text="Dasar teori di balik MineBrief ID, dari kalimat biasa sampai menjadi jawaban. Angka contohnya adalah keluaran asli model yang dipakai website ini, kecuali yang diberi keterangan."/>

    <section class="block" aria-labelledby="alur"><header class="block__head"><div><span class="eyebrow">Gambaran besar</span><h2 id="alur" class="big">Empat langkah dari teks ke jawaban</h2></div></header>
      <ol class="goals"><li v-for="(s, i) in STEPS" :key="s[0]" class="card card--stack"><i>{{ i + 1 }}</i><h3>{{ s[0] }}</h3><p><b>{{ s[1] }}.</b> {{ s[2] }}</p></li></ol></section>

    <section class="card card--stack lesson" aria-labelledby="token"><header><span class="eyebrow">Langkah 1 · Tokenisasi</span><h2 id="token" class="big">Kalimat dipecah menjadi token</h2></header>
      <div class="background__text"><p>Model tidak membaca huruf, tetapi nomor. <b>Tokenizer</b> memecah kalimat menjadi potongan kata dari daftar kosakatanya, lalu menggantinya dengan nomor. Cara ini disebut subword, dan di sini memakai SentencePiece (Kudo & Richardson, 2018).</p></div>
      <div class="token-rows"><div v-for="t in TOKENS" :key="t[0]"><span>{{ t[0] }}</span><ol class="tokens"><li v-for="(k, i) in t[1]" :key="i">{{ k[0] }}<small>{{ k[1] }}</small></li></ol></div></div>
      <p class="finding">Kata umum seperti <b>emas</b> cukup satu token. Istilah tambang seperti <b>pengupasan</b> dan <b>hilirisasi</b> pecah menjadi tiga, karena tidak ada utuh di kosakata model.</p></section>

    <section class="card card--stack lesson" aria-labelledby="makna"><header><span class="eyebrow">Langkah 2 · Embedding</span><h2 id="makna" class="big">Makna diubah menjadi 384 angka</h2></header>
      <div class="background__text"><p>Satu kalimat diwakili 384 angka, yaitu rata-rata dari angka semua tokennya. Kalimat yang maknanya dekat menghasilkan angka yang mirip. Cara ini dikenalkan oleh Sentence-BERT (Reimers & Gurevych, 2019), lalu diperluas ke banyak bahasa (2020).</p></div>
      <p class="formula"><code>kemiripan(A, B) = (A · B) / (|A| × |B|)</code><span>Cosine similarity. Nilai 1 berarti searah, dan sekitar 0 berarti tidak berkaitan.</span></p>
      <div><h3>Dibandingkan dengan "Produksi emas naik tahun ini"</h3>
        <ul class="hbars hbars--gap"><li v-for="s in SIMILAR" :key="s[0]" :class="{ 'is-best': s[1] > .5 }"><span>{{ s[0] }}<small>{{ s[2] }}</small></span><i><b :style="{ width: Math.max(0, s[1]) * 100 + '%' }"></b></i><em>{{ decimal(s[1], 3) }}</em></li></ul></div>
      <p class="finding">Kalimat <b>bahasa Inggris</b> dengan arti yang sama justru paling mirip. Inilah sebabnya pertanyaan Indonesia bisa menemukan isi laporan berbahasa Inggris.</p>
      <div class="box"><h3>Coba sendiri</h3><div class="router-try try-pair"><input v-model="pair.a" type="text" aria-label="Kalimat pertama"><input v-model="pair.b" type="text" aria-label="Kalimat kedua"><button type="button" class="btn" :disabled="pair.busy" @click="compare">{{ pair.busy ? 'Menghitung…' : 'Hitung kemiripan' }}</button></div>
        <p aria-live="polite"><template v-if="pair.score !== null">Kemiripan: <b class="score">{{ decimal(pair.score, 3) }}</b></template><template v-else-if="pair.error">{{ pair.error }}</template><template v-else-if="models.embed.state !== 'ready'">Model {{ models.embed.mb }} MB diunduh saat tombol ditekan pertama kali.</template><template v-else>Tulis dua kalimat, lalu tekan tombolnya.</template></p></div></section>

    <section class="card card--stack lesson" aria-labelledby="peta"><header><span class="eyebrow">Gambar embedding</span><h2 id="peta" class="big">Berita setopik cenderung berkumpul</h2></header>
      <div class="background__text"><p>Tiap titik adalah satu dari 54 berita contoh. Letaknya dihitung dari embedding saja, <b>tanpa memberi tahu kategorinya</b>. Titik kuning adalah kategori pada judul gambar, titik abu-abu kategori lain.</p></div>
      <div class="maps"><figure v-for="p in PANELS" :key="p.name"><svg viewBox="0 0 200 160" role="img" :aria-label="'Sebaran berita ' + p.name"><circle v-for="(d, i) in p.dots" :key="i" :cx="d.x" :cy="d.y" :r="d.on ? 5 : 3.5" :class="{ 'is-on': d.on }"><title>{{ d.title }}</title></circle></svg><figcaption>{{ p.name }}</figcaption></figure></div>
      <p class="finding">Rata-rata kemiripan berita <b>sekategori 0,51</b>, sedangkan <b>antarkategori 0,29</b>. Karena sudah cukup terpisah, empat contoh per kategori bisa dipakai untuk melatih pengklasifikasi.</p>
      <p class="muted">384 angka diringkas menjadi dua dengan PCA, yang memuat sekitar 27% ragam datanya. Jadi gambar ini penyederhanaan dari jarak yang sebenarnya.</p></section>

    <section class="card card--stack lesson" aria-labelledby="attention"><header><span class="eyebrow">Langkah 3 · Transformer</span><h2 id="attention" class="big">Attention membuat tiap kata melihat kata lain</h2></header>
      <div class="background__text"><p>Semua model bahasa di sini memakai <b>Transformer</b> (Vaswani dkk., 2017). Intinya adalah attention: sebelum menentukan makna sebuah token, model melihat seluruh kalimat dan memilih token mana yang perlu diperhatikan. Contohnya, kata <b>bunga</b> bisa berarti suku bunga atau tanaman, tergantung kata di sekitarnya.</p></div>
      <p class="formula"><code>Attention(Q, K, V) = softmax(Q · Kᵀ / √d) · V</code><span>d adalah panjang vektor Key. Pembagian ini menjaga angkanya tetap stabil.</span></p>
      <div class="models"><div v-for="q in QKV" :key="q[0]" class="box"><h3>{{ q[0] }}</h3><p>{{ q[1] }}</p></div></div>
      <p class="finding"><b>Softmax</b> mengubah skor menjadi bobot yang jumlahnya 1. Contoh hitungan sederhana (bukan keluaran model): skor 2, 1, dan 0 menjadi bobot <b>0,67</b>, <b>0,24</b>, dan <b>0,09</b>. Token dengan skor tertinggi paling berpengaruh.</p>
      <div class="compare"><table><caption><h3>Ukuran Transformer di website ini</h3></caption><thead><tr><th scope="col">Model</th><th scope="col">Bagian</th><th scope="col">Lapisan</th><th scope="col">Attention head</th><th scope="col">Panjang vektor</th><th scope="col">Dipakai untuk</th></tr></thead>
        <tbody><tr v-for="s in SIZES" :key="s[0]"><th scope="row">{{ s[0] }}</th><td v-for="(c, i) in s.slice(1)" :key="i">{{ c }}</td></tr></tbody></table></div>
      <p class="muted">BERT (Devlin dkk., 2019) memakai encoder saja dan membaca kalimat dari dua arah. XLM-RoBERTa (Conneau dkk., 2020) memakai cara serupa untuk 100 bahasa. Model terjemahan menambahkan decoder untuk menulis kalimat baru.</p></section>

    <section class="block" aria-labelledby="klasifikasi"><header class="block__head"><div><span class="eyebrow">Langkah 4 · Klasifikasi</span><h2 id="klasifikasi" class="big">Empat cara menentukan kategori berita</h2></div></header>
      <div class="halves halves--tight"><article v-for="c in CLASSIFIERS" :key="c[0]" class="box"><h3>{{ c[0] }}</h3><p>{{ c[1] }}</p></article></div>
      <p class="note"><span>Logistic Regression memberi skor untuk tiap kategori, lalu softmax mengubahnya menjadi peluang: <b>P(kategori) = softmax(W · x + b)</b>, dengan x adalah embedding berita. Zero-shot memakai pendekatan entailment (Yin dkk., 2019).</span></p></section>

    <section class="card card--stack lesson" aria-labelledby="qa"><header><span class="eyebrow">Langkah 4 · Tanya jawab</span><h2 id="qa" class="big">Cari dulu, baru baca</h2></header>
      <div class="background__text"><p>Model tanya jawab hanya bisa membaca teks pendek sekaligus. Karena itu dokumen dipotong, lalu dicari tiga potongan yang paling relevan. Pola ini dikenal sebagai <b>retriever dan reader</b> (Karpukhin dkk., 2020).</p><p>Contoh: <b>"Berapa lama perbaikan pabrik penggerusan berlangsung?"</b></p></div>
      <div class="compare"><table><caption><h3>Retriever: tiga potongan teratas</h3></caption><thead><tr><th scope="col">Berita</th><th scope="col">Kemiripan makna</th><th scope="col">Ditambah kecocokan kata</th><th scope="col">Jawaban yang dibaca</th><th scope="col">Keyakinan</th></tr></thead>
        <tbody><tr v-for="(r, i) in RETRIEVED" :key="r[0]" :class="{ 'is-pick': !i }"><th scope="row">{{ r[0] }}</th><td>{{ decimal(r[1], 3) }}</td><td>{{ decimal(r[2], 3) }}</td><td>{{ r[3] }}</td><td>{{ decimal(r[4] * 100, 0) }}%</td></tr></tbody></table></div>
      <p class="finding">Dari makna saja, dua berita teratas <b>hampir seri</b> (0,619 dan 0,617). Kecocokan kata membuat berita yang benar unggul jauh.</p>
      <div class="compare"><table><caption><h3>Reader: menebak awal dan akhir jawaban</h3></caption><thead><tr><th scope="col">Token</th><th scope="col">Peluang awal jawaban</th><th scope="col">Peluang akhir jawaban</th></tr></thead>
        <tbody><tr v-for="s in SPAN" :key="s[0]"><th scope="row">{{ s[0] }}</th><td v-for="i in [1, 2]" :key="i" :style="{ background: 'rgb(255 194 26 / ' + s[i] * .45 + ')' }">{{ decimal(s[i], 3) }}</td></tr></tbody></table></div>
      <p class="finding">Jawaban dimulai di <b>11</b> dan berakhir di <b>hari</b>. Skornya 0,808 × 0,884 = <b>0,714</b>, jauh di atas skor "tidak ada jawaban", yaitu 0,002. Model dilatih dengan SQuAD 2.0, yang memuat soal tanpa jawaban (Rajpurkar dkk., 2018).</p>
      <p class="muted">Tabel kedua memakai satu kalimat saja dan pertanyaan yang sedikit lebih pendek, jadi skornya berbeda dengan tabel pertama.</p></section>

    <section class="block" aria-labelledby="rag"><div class="compare"><table><caption><h2 id="rag" class="big">Apa bedanya dengan chatbot RAG generatif?</h2></caption><thead><tr><th scope="col">Pembeda</th><th scope="col">MineBrief ID (ekstraktif)</th><th scope="col">RAG generatif (Lewis dkk., 2020)</th></tr></thead>
        <tbody><tr v-for="r in RAG" :key="r[0]"><th scope="row">{{ r[0] }}</th><td class="is-soft">{{ r[1] }}</td><td class="is-soft">{{ r[2] }}</td></tr></tbody></table></div>
      <p class="note"><span>Cara ekstraktif dipilih karena angka di laporan keuangan <b>harus bisa ditelusuri</b> ke kalimat dan halaman aslinya.</span></p></section>

    <section class="halves halves--tight" aria-label="Ringkasan dan terjemahan">
      <article class="card card--stack lesson"><header><span class="eyebrow">Langkah 4 · Ringkasan</span><h2 class="big">Memilih atau menulis ulang</h2></header>
        <p class="finding"><b>Ekstraktif</b> memilih kalimat asli yang paling dekat dengan inti dokumen. Ini yang dipakai website.</p><p class="finding"><b>Abstraktif</b> menulis kalimat baru. bert2bert memakai BERT sebagai encoder dan decoder sekaligus (Rothe dkk., 2020), dan diuji di Eksperimen 2.</p>
        <p class="formula"><code>skor = kedekatan ke inti + 0,25 × posisi</code><span>Kalimat awal mendapat nilai lebih, dan kalimat yang isinya berulang dilewati.</span></p></article>
      <article class="card card--stack lesson"><header><span class="eyebrow">Langkah 4 · Terjemahan</span><h2 class="big">Glosarium memberi tahu istilah yang benar</h2></header>
        <p class="finding">opus-mt (Tiedemann & Thottingal, 2020) dilatih dengan teks umum, jadi istilah tambang sering meleset.</p>
        <ol class="swap"><li><small>Kalimat asli</small>Biaya tunai per ons emas turun …</li><li><small>Istilah diganti lebih dulu</small><b>cash cost</b> per ons emas turun …</li><li><small>Hasil model</small><b>Cash cost</b> per ounce of gold drops …</li></ol>
        <p class="muted">Dinu dkk. (2019) melatih model supaya mengikuti istilah yang diberikan. Penelitian ini memakai cara yang lebih sederhana: istilahnya diganti sebelum diterjemahkan, tanpa melatih ulang.</p></article></section>

    <section class="card card--stack lesson" aria-labelledby="istilah"><header><span class="eyebrow">Kamus istilah</span><h2 id="istilah" class="big">Istilah yang sering muncul</h2></header>
      <dl class="terms"><div v-for="g in GLOSSARY" :key="g[0]"><dt>{{ g[0] }}</dt><dd>{{ g[1] }}</dd></div></dl></section>

    <refs title="Daftar pustaka teori dan metode" :items="METHOD_REFS"/>`,
}
