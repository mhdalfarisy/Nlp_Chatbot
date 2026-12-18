// Halaman Arsitektur: alur satu pesan, percobaan router, dan daftar model.

import { computed, ref } from '../vendor/vue.js'
import { Hero } from './components.js'
import { TOOLS, route } from './router.js'

export const STAGES = [
  ['Pesan masuk', 'Pertanyaan atau perintah', 'Anda menulis kalimat biasa, misalnya "ringkas berita longsor lalu terjemahkan". Sumbernya bisa 54 berita contoh, teks tempelan, atau laporan PDF.', 'Teks PDF dibaca per halaman dengan pdf.js, lalu dipotong menjadi bagian sekitar 110 kata yang saling tumpang tindih 30 kata. Nomor halamannya ikut disimpan.'],
  ['Router intent', 'Memilih alat', 'Router membaca maksud kalimat dan menentukan alat apa saja yang dijalankan beserta urutannya. Inilah bagian agentic dari sistem.', 'Tingkat pertama mencocokkan kata kunci. Kalau tidak ada yang cocok, tingkat kedua membandingkan makna kalimat dengan contoh perintah memakai embedding.'],
  ['Pencarian', 'Mencari bagian relevan', 'Pertanyaan diubah menjadi 384 angka yang mewakili maknanya, lalu dibandingkan dengan semua potongan dokumen. Tiga potongan terdekat diambil.', 'Skor = kemiripan makna + kecocokan kata. Kata yang jarang muncul, seperti nama perusahaan, bernilai lebih besar. Modelnya multibahasa, jadi pertanyaan Indonesia bisa menemukan teks Inggris.'],
  ['Alat NLP', 'Mengerjakan tugas', 'Tiap alat punya model sendiri: mengambil jawaban, meringkas, menerjemahkan, mengklasifikasi, menandai risiko, atau mengambil angka kunci.', 'Semua model berjalan di browser dengan ONNX Runtime, di jalur terpisah supaya halaman tidak macet. Model baru diunduh saat pertama kali diperlukan.'],
  ['Jawaban', 'Disertai sumber', 'Jawaban ditampilkan bersama kalimat asalnya, judul berita atau nomor halaman, dan tingkat keyakinan. Kalau keyakinannya terlalu rendah, chatbot mengaku tidak menemukan jawaban.', 'Setiap langkah dicatat dengan model dan waktunya. Buka bagian "langkah" di atas jawaban untuk melihatnya.'],
]
export const MODELS = [
  ['Pencarian, klasifikasi, ringkasan', 'paraphrase-multilingual-MiniLM-L12-v2', '36 MB', 'Sama dengan notebook, dikecilkan'],
  ['Tanya jawab', 'xlm-roberta-base-squad2', '115 MB', 'Sama dengan notebook, dikecilkan'],
  ['Terjemahan ID ke EN', 'opus-mt-id-en + glosarium', '103 MB', 'Sama dengan notebook, 8 bit'],
  ['Terjemahan EN ke ID', 'opus-mt-en-id', '103 MB', 'Sama dengan notebook, 8 bit'],
  ['Radar risiko dan angka kunci', 'Kamus kata dan pola angka', '0 MB', 'Aturan, tanpa model'],
]

export const ArchitectureView = {
  components: { Hero },
  setup() {
    const active = ref(0), text = ref('ringkas berita longsor lalu terjemahkan')
    const plan = computed(() => text.value.trim() ? route(text.value) : null)
    const chain = computed(() => plan.value?.chain.map((c) => TOOLS[c] ?? { label: 'Sapaan', model: 'Aturan kata kunci' }) ?? [])
    return { STAGES, MODELS, active, text, plan, chain, EXAMPLES: ['Berapa laba bersih AMMAN?', 'seberapa besar risikonya?', 'ini masuk kategori apa?', 'buat brief lengkap'] }
  },
  template: `
    <hero eyebrow="Arsitektur" title="Dari pertanyaan sampai jawaban" text="Satu pesan melewati lima tahap. Pilih tahapnya untuk melihat apa yang terjadi di dalamnya."/>
    <section class="block" aria-label="Lima tahap">
      <ol class="flow"><li v-for="(s, i) in STAGES" :key="s[0]"><button type="button" :aria-pressed="i === active" @click="active = i"><i>{{ i + 1 }}</i><b>{{ s[0] }}</b><small>{{ s[1] }}</small></button></li></ol>
      <article class="card card--stack lesson" aria-live="polite"><h2 class="big">{{ active + 1 }}. {{ STAGES[active][0] }}</h2><p class="finding">{{ STAGES[active][2] }}</p><p class="muted">{{ STAGES[active][3] }}</p></article>
    </section>

    <section class="card card--stack lesson" aria-labelledby="coba"><header><span class="eyebrow">Coba router</span><h2 id="coba" class="big">Tulis perintah, lihat alat yang dipilih</h2></header>
      <div class="router-try"><input v-model="text" type="text" aria-label="Perintah untuk router">
        <div class="chat__starters" style="padding: 0; border: 0"><button v-for="e in EXAMPLES" :key="e" type="button" class="option" @click="text = e">{{ e }}</button></div>
        <ol v-if="chain.length" class="chain" aria-live="polite"><template v-for="(c, i) in chain" :key="i"><li aria-hidden="true" v-if="i" style="padding: 0; border: 0; background: none">→</li><li>{{ c.label }}<small>{{ c.model }}</small></li></template></ol>
        <p v-else-if="text.trim()" class="muted">Tidak ada kata kunci yang cocok. Di chatbot, kalimat ini diteruskan ke tingkat kedua, yaitu kemiripan makna.</p></div></section>

    <section class="card card--table" aria-labelledby="model"><header class="card__head" style="padding: 16px 20px"><h2 id="model">Model yang dipakai di website</h2></header>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Tugas</th><th scope="col">Model</th><th scope="col" class="num">Unduhan</th><th scope="col">Keterangan</th></tr></thead>
        <tbody><tr v-for="m in MODELS" :key="m[0]"><th scope="row">{{ m[0] }}</th><td><code>{{ m[1] }}</code></td><td class="num">{{ m[2] }}</td><td>{{ m[3] }}</td></tr></tbody></table></div></section>
    <p class="note"><span>Perbedaan dengan notebook: ringkasan di website <b>memilih kalimat inti</b> dari dokumen, bukan menulis ulang dengan bert2bert, karena model itu terlalu besar untuk browser. Tingkat kedua router memakai embedding, bukan zero-shot mDeBERTa, yang di Eksperimen 1 lebih lambat dan kurang tepat.</span></p>`,
}
