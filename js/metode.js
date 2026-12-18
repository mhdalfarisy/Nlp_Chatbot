// Halaman Data dan Metode: korpus uji, rancangan eksperimen, pengaturan model, dan rumus metrik dengan hitungan aslinya.

import { Hero } from './components.js'

export const FLOW = [
  ['Menyusun data uji', '48 berita berlabel, ringkasan acuan, kalimat istilah, dan soal laporan PDF.'],
  ['Membagi data', '24 berita untuk melatih dan 24 untuk menguji, sama banyak di tiap kategori.'],
  ['Menjalankan eksperimen', 'Empat eksperimen, masing-masing dengan pembanding sederhana (baseline).'],
  ['Menganalisis hasil', 'Menghitung skor, lalu memeriksa jawaban yang salah satu per satu.'],
  ['Membangun chatbot', 'Cara yang terpilih digabung menjadi chatbot, lalu modelnya dikecilkan agar muat di browser.'],
]
// [kategori, rata-rata kata, paling pendek, paling panjang, contoh judul]
export const CORPUS = [
  ['Produksi', 60, 51, 77, 'Produksi konsentrat Bukit Seruni naik 18 persen'],
  ['K3', 51, 44, 68, 'Dinding lubang tambang runtuh, dua operator alat berat luka'],
  ['Harga & Pasar', 45, 37, 62, 'Harga emas melemah setelah bank sentral AS naikkan suku bunga'],
  ['Regulasi', 42, 35, 53, 'Pemerintah terbitkan aturan baru kewajiban pemurnian di dalam negeri'],
  ['Lingkungan-Sosial', 42, 35, 61, 'Warga protes dugaan pencemaran sungai oleh limbah tambang'],
  ['Korporasi', 44, 37, 54, 'Perusahaan tambang akuisisi 60 persen saham proyek emas'],
]
export const OTHER = [
  ['12', 'Ringkasan acuan', 'Ditulis untuk 12 berita, sebagai pembanding ringkasan model.'],
  ['20', 'Kalimat uji istilah', 'Memuat 27 istilah yang wajib diterjemahkan dengan tepat, misalnya batuan penutup menjadi overburden.'],
  ['29', 'Istilah glosarium', 'Pasangan istilah tambang bahasa Indonesia dan Inggris.'],
  ['16', 'Soal laporan PDF', 'Pertanyaan Indonesia untuk rilis kinerja AMMAN 9M 2026 yang asli: 15 halaman, 62 potongan.'],
]
export const DESIGN = [
  ['1. Klasifikasi', '24 latih, 24 uji', 'TF-IDF, embedding, zero-shot, IndoBERT', 'Akurasi, Macro-F1'],
  ['2. Ringkasan', '12 berita beracuan', 'Kalimat pertama, bert2bert, t5-base', 'ROUGE-1, ROUGE-2, ROUGE-L'],
  ['3. Tanya jawab', '16 soal, 15 halaman PDF', 'Tanpa pencarian, dengan pencarian', 'Jawaban benar, halaman benar, waktu'],
  ['4. Glosarium', '20 kalimat, 27 istilah', 'Tanpa glosarium, dengan glosarium', 'Istilah tepat'],
]
export const SETTINGS = [
  ['TF-IDF + Logistic Regression', 'Kata tunggal dan pasangan kata, C = 10'],
  ['Embedding + Logistic Regression', 'MiniLM multilingual, 384 angka, C = 4'],
  ['IndoBERT fine-tuning', '10 epoch, batch 4, learning rate 0,00004, maksimal 256 token, seed 42'],
  ['bert2bert', 'Beam 6, panjang 30 sampai 110 token, rangkaian 3 token tidak boleh berulang'],
  ['t5-base', 'Beam 4, panjang 20 sampai 80 token, rangkaian 2 token tidak boleh berulang'],
  ['Tanya jawab dengan pencarian', 'Potongan 110 kata, tumpang tindih 30 kata, ambil 3 teratas'],
  ['Tanya jawab tanpa pencarian', 'Membaca seluruh dokumen, jendela 384 token yang tumpang tindih 128 token'],
  ['Terjemahan', 'opus-mt-id-en, glosarium 29 istilah, lalu koreksi sesudah terjemahan'],
]
export const METRICS = [
  ['Akurasi', 'berita benar / semua berita', '95,8%', 'Embedding + Logistic Regression: 23 / 24. Satu berita saja bernilai 4,2 poin.'],
  ['Precision', 'benar ditebak X / semua yang ditebak X', '1,00', 'Kategori Produksi: 3 berita ditebak Produksi, ketiganya benar. 3 / 3.'],
  ['Recall', 'benar ditebak X / semua yang memang X', '0,75', 'Kategori Produksi: ada 4 berita, yang tertangkap 3. 3 / 4.'],
  ['F1', '2 × precision × recall / (precision + recall)', '0,86', 'Kategori Produksi: 2 × 1,00 × 0,75 / 1,75.'],
  ['Macro-F1', 'rata-rata F1 semua kategori', '0,958', '(0,857 + 0,889 + 1 + 1 + 1 + 1) / 6. Semua kategori dianggap sama penting.'],
  ['ROUGE-1', 'F1 dari kata yang sama', '0,577', 'Contoh satu berita, kalimat pertama: 15 kata sama, dari 26 kata ringkasan dan 26 kata acuan.'],
  ['ROUGE-2', 'F1 dari pasangan kata yang sama', '0,400', 'Contoh yang sama: 10 dari 25 pasangan kata.'],
  ['ROUGE-L', 'F1 dari urutan kata terpanjang yang sama', '0,346', 'Contoh yang sama: 9 kata muncul dalam urutan yang sama, 9 / 26.'],
  ['Jawaban benar', 'soal yang jawabannya memuat angka kunci / semua soal', '62,5%', 'Dengan pencarian: 10 / 16. Dinilai otomatis dengan mencocokkan angka.'],
  ['Halaman benar', 'soal yang halamannya memuat angka kunci / semua soal', '87,5%', 'Dengan pencarian: 14 / 16.'],
  ['Istilah tepat', 'istilah yang diterjemahkan tepat / semua istilah', '81,5%', 'Dengan glosarium: 22 / 27.'],
]

export const MethodView = {
  components: { Hero },
  setup: () => ({ FLOW, CORPUS, OTHER, DESIGN, SETTINGS, METRICS }),
  template: `
    <hero eyebrow="Data dan metode" title="Bagaimana penelitian ini dilakukan?" text="Dari mana datanya, bagaimana pengujiannya dirancang, dan bagaimana setiap skor dihitung.">
      <div class="figure"><b>48</b><span>berita berlabel</span></div><div class="figure"><b>24 / 24</b><span>latih / uji</span></div><div class="figure"><b>4</b><span>eksperimen</span></div>
    </hero>

    <section class="block" aria-labelledby="langkah"><header class="block__head"><div><span class="eyebrow">Alur penelitian</span><h2 id="langkah" class="big">Lima langkah penelitian</h2></div></header>
      <ol class="goals goals--five"><li v-for="(f, i) in FLOW" :key="f[0]" class="card card--stack"><i>{{ i + 1 }}</i><h3>{{ f[0] }}</h3><p>{{ f[1] }}</p></li></ol></section>

    <section class="card card--stack lesson" aria-labelledby="korpus"><header><span class="eyebrow">Data</span><h2 id="korpus" class="big">MineBrief-Bench: 48 berita, enam kategori</h2></header>
      <div class="compare"><table><thead><tr><th scope="col">Kategori</th><th scope="col">Latih</th><th scope="col">Uji</th><th scope="col">Rata-rata kata</th><th scope="col">Terpendek dan terpanjang</th><th scope="col">Contoh judul</th></tr></thead>
        <tbody><tr v-for="c in CORPUS" :key="c[0]"><th scope="row">{{ c[0] }}</th><td>4</td><td>4</td><td>{{ c[1] }}</td><td>{{ c[2] }} dan {{ c[3] }}</td><td>{{ c[4] }}</td></tr></tbody></table></div>
      <p class="finding"><b>Beritanya sintetis.</b> Isinya ditulis khusus untuk penelitian dengan gaya berita daring. Nama perusahaan dan angkanya fiktif, supaya tidak merujuk ke peristiwa nyata. Labelnya ditetapkan saat berita ditulis.</p>
      <p class="muted">Website memuat 54 berita contoh: 48 dari MineBrief-Bench dan 6 berita tambahan. Pengklasifikasi di chatbot dilatih dengan seluruh 48 berita, sedangkan skor di halaman Hasil Uji memakai 24 berita latih saja.</p></section>

    <section class="block" aria-labelledby="pendukung"><header class="block__head"><div><span class="eyebrow">Data pendukung</span><h2 id="pendukung" class="big">Untuk ringkasan, istilah, dan tanya jawab</h2></div></header>
      <div class="goals reasons"><div v-for="o in OTHER" :key="o[1]" class="box"><b>{{ o[0] }}</b><h3>{{ o[1] }}</h3><p>{{ o[2] }}</p></div></div></section>

    <section class="block" aria-label="Rancangan eksperimen">
      <div class="compare"><table><caption><h2 class="big">Rancangan empat eksperimen</h2></caption><thead><tr><th scope="col">Eksperimen</th><th scope="col">Data</th><th scope="col">Yang dibandingkan</th><th scope="col">Metrik</th></tr></thead>
        <tbody><tr v-for="d in DESIGN" :key="d[0]"><th scope="row">{{ d[0] }}</th><td>{{ d[1] }}</td><td>{{ d[2] }}</td><td class="is-soft">{{ d[3] }}</td></tr></tbody></table></div>
      <div class="compare"><table><caption><h3>Pengaturan model</h3></caption><thead><tr><th scope="col">Metode</th><th scope="col">Pengaturan</th></tr></thead>
        <tbody><tr v-for="s in SETTINGS" :key="s[0]"><th scope="row">{{ s[0] }}</th><td class="is-soft">{{ s[1] }}</td></tr></tbody></table></div>
      <p class="muted">Semua eksperimen dijalankan di Google Colab dengan CPU. Kode dan notebooknya ada di folder penelitian pada <a href="https://github.com/mhdalfarisy/Nlp_Chatbot/tree/main/penelitian" target="_blank" rel="noopener">repo GitHub</a>.</p></section>

    <section class="block" aria-labelledby="rumus"><header class="block__head"><div><span class="eyebrow">Rumus metrik</span><h2 id="rumus" class="big">Cara menghitung tiap skor, dengan angka penelitian ini</h2></div></header>
      <ul class="papers sums"><li v-for="m in METRICS" :key="m[0]"><span><b>{{ m[0] }}</b><code>{{ m[1] }}</code></span><em>{{ m[2] }}</em><p>{{ m[3] }}</p></li></ul>
      <p class="muted">Skor ROUGE di atas adalah contoh untuk satu berita. Rata-rata 12 berita ada di halaman <a href="#hasil">Hasil Uji</a>. ROUGE diperkenalkan oleh Lin (2004).</p></section>`,
}
