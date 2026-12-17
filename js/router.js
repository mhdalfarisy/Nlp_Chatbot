// Router intent: membaca perintah bebas lalu memilih alat. Porting dan pengembangan dari agent.py.

export const TOOLS = {
  sapa: { label: 'Sapaan', model: 'Aturan kata kunci' },
  bantuan: { label: 'Bantuan', model: 'Aturan kata kunci' },
  ringkas: { label: 'Ringkasan', model: 'MiniLM multilingual (ekstraktif)' },
  terjemah: { label: 'Terjemahan', model: 'opus-mt + glosarium' },
  klasifikasi: { label: 'Klasifikasi', model: 'MiniLM + Logistic Regression' },
  risiko: { label: 'Radar risiko', model: 'Kamus kata risiko' },
  angka: { label: 'Angka kunci', model: 'Pola angka dan satuan' },
  daftar: { label: 'Daftar berita', model: 'MiniLM multilingual' },
  tanya: { label: 'Tanya jawab', model: 'MiniLM + XLM-RoBERTa QA' },
}

// Awal kata yang dicocokkan. "\b" di depan membuat "apa" tidak cocok dengan "kapan".
const RULES = [
  ['brief', /\b(brief|laporan lengkap|analisis lengkap|analisa lengkap|semuanya|proses semua|olah semua)/],
  ['ringkas', /\b(ringkas|rangkum|meringkas|merangkum|summar|intisari|inti berita|resume|poin penting|persingkat)/],
  ['terjemah', /\b(terjemah|diterjemah|menerjemah|translat|alih bahasa|(ke|dalam|versi) (bahasa )?(inggris|indonesia|english)|bahasa inggrisnya)/],
  ['klasifikasi', /\b(kategori|klasifikasi|classif|topik|jenis berita|termasuk berita apa|peta halaman)/],
  ['risiko', /\b(risiko|resiko|risk|bahaya|radar|prioritas|seberapa (bahaya|gawat|mendesak))/],
  ['angka', /\b(angka|indikator|key (numbers?|figures?)|data penting)/],
  ['daftar', /\b(daftar|list|cari(kan)? berita|berita apa saja|tampilkan berita|ada berita)/],
]
const QUESTION = /\b(siapa|apa|apakah|berapa|kapan|di ?mana|mengapa|kenapa|bagaimana|sebutkan|jelaskan|what|who|when|where|why|how)\b|\?/
const GREETING = /^(halo+|hai+|hi|hello|hey|selamat (pagi|siang|sore|malam)|assalam\S*|permisi|p)\b[\s!.,]*(bot|minebrief|kak|min)?[\s!.,]*$/
const THANKS = /^(terima ?kasih|makasih|thanks?|thank you|oke?|ok|sip|mantap|baik)\b[\s\S]{0,20}$/
const HELP = /\b(bantuan|help|bisa apa|apa yang bisa|cara pakai|cara menggunakan|fitur|siapa (kamu|anda)|kamu siapa)\b/

/** Kembalikan { chain, method } atau null kalau tidak ada aturan yang cocok. */
export function route(text) {
  const t = text.toLowerCase().trim()
  if (GREETING.test(t)) return { chain: ['sapa'], method: 'aturan' }
  if (THANKS.test(t)) return { chain: ['terima'], method: 'aturan' }
  if (HELP.test(t)) return { chain: ['bantuan'], method: 'aturan' }
  const hit = RULES.filter(([, pattern]) => pattern.test(t)).map(([name]) => name)
  if (hit.includes('brief')) return { chain: ['klasifikasi', 'risiko', 'ringkas', 'terjemah'], method: 'aturan', brief: true }
  // "Berapa angka produksi ...?" adalah pertanyaan, bukan perintah.
  if (/^(berapa|siapa|kapan|di ?mana|mengapa|kenapa|bagaimana)\b/.test(t) && !hit.includes('klasifikasi')) return { chain: ['tanya'], method: 'aturan' }
  if (hit.includes('daftar')) return { chain: ['daftar'], method: 'aturan' }
  if (hit.length) return { chain: hit, method: 'aturan' }
  if (QUESTION.test(t)) return { chain: ['tanya'], method: 'aturan' }
  return null
}

// Contoh kalimat untuk tingkat kedua: kemiripan makna, dipakai kalau tidak ada kata kunci yang cocok.
export const EXAMPLES = {
  ringkas: ['buat versi pendeknya', 'apa inti dari dokumen ini', 'jelaskan secara singkat'],
  terjemah: ['ubah ke english', 'saya butuh versi untuk investor asing'],
  klasifikasi: ['ini berita tentang apa', 'masuk kelompok mana'],
  risiko: ['apakah ini gawat', 'ada masalah keselamatan atau lingkungan'],
  angka: ['tampilkan nilai dan jumlah yang disebut', 'data kuantitatif di laporan'],
}

const COMMAND_WORDS = /\b(tolong|coba|mohon|buatkan|buat|berikan|beri|saya|aku|minta|bisa|dong|ya|yg|yang|lalu|kemudian|terus|dan|serta|ke|dalam|versi|bahasa|inggris\w*|indonesia|english|ringkas\w*|rangkum\w*|meringkas|merangkum|summar\w*|terjemah\w*|translate|kategori\w*|klasifikasi\w*|topik\w*|risiko\w*|resiko\w*|radar|prioritas\w*|angka\w*|kunci\w*|penting\w*|poin|inti\w*|isi\w*|singkat\w*|persingkat|pendek\w*|resume|besar|bahaya\w*|gawat|mendesak|jenis\w*|ubah|english|brief|lengkap|laporan|analisis|analisa|daftar|list|cari\w*|tampilkan|berita\w*|artikel\w*|dokumen\w*|teks|ini|itu|tersebut|tadi|apa|saja|ada|masuk|termasuk|tentang|soal|mengenai|hasil\w*|nya|semua\w*|seberapa|tingkat)\b/gi
/** Sisa perintah setelah kata perintahnya dibuang, misalnya "ringkas berita longsor" menjadi "longsor". */
export const subject = (text) => text.replace(COMMAND_WORDS, ' ').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim()
