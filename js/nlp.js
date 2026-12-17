// Olah teks tanpa model: pecah kalimat, potong dokumen, glosarium, risiko, angka kunci. Porting dari mb_core.py.

const STOP_ID = new Set('yang dan di ke dari untuk dengan pada adalah ini itu dalam akan tidak juga sebagai oleh atau karena telah sudah serta bahwa tersebut'.split(' '))
const STOP_EN = new Set('the and of to in for with on is this that be will not also as by or because has have from which are was were its their'.split(' '))

export function language(text) {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? []
  const count = (stop) => words.filter((w) => stop.has(w)).length
  return count(STOP_EN) > count(STOP_ID) ? 'en' : 'id'
}

// Di laporan PDF, poin ditandai "•" atau huruf "o" lepas. Tiap poin dianggap satu kalimat.
const BULLET = /\s*[•▪●]\s*|\s+o\s+(?=[A-Z])/
export const sentences = (text) => text.replace(/\s+/g, ' ').trim().split(BULLET)
  .flatMap((part) => part.split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)).map((s) => s.trim()).filter((s) => s.length > 25)

export const countWords = (text) => text.split(/\s+/).filter(Boolean).length

/** Potong tiap halaman menjadi bagian sekitar 110 kata yang saling tumpang tindih 30 kata. */
export function passages(pages, size = 110, overlap = 30) {
  const out = []
  for (const { page, text } of pages) {
    const words = text.split(/\s+/).filter(Boolean)
    for (let i = 0; i < words.length; i += size - overlap) {
      const part = words.slice(i, i + size)
      if (part.length < 15 && i > 0) break
      out.push({ page, text: part.join(' ') })
      if (i + size >= words.length) break
    }
  }
  return out
}

export const GLOSSARY = {
  'longsor': 'landslide', 'tanah longsor': 'landslide', 'runtuhan': 'collapse', 'dinding lereng': 'pit wall', 'lubang tambang': 'mine pit',
  'jalan angkut': 'haul road', 'batuan penutup': 'overburden', 'nisbah pengupasan': 'stripping ratio', 'kadar bijih': 'ore grade', 'bijih': 'ore',
  'tingkat perolehan': 'recovery rate', 'biaya tunai': 'cash cost', 'konsentrat': 'concentrate', 'katoda tembaga': 'copper cathode', 'smelter': 'smelter',
  'pemurnian': 'refining', 'hilirisasi': 'downstreaming', 'tailing': 'tailings', 'reklamasi': 'reclamation', 'izin usaha pertambangan': 'mining business permit',
  'inspektur tambang': 'mine inspector', 'baut batuan': 'rock bolt', 'peledakan': 'blasting', 'alat berat': 'heavy equipment',
  'tambang bawah tanah': 'underground mine', 'tambang terbuka': 'open pit mine', 'dini hari': 'early morning', 'royalti': 'royalty', 'bea keluar': 'export duty',
}
const TERMS = Object.entries(GLOSSARY).sort((a, b) => b[0].length - a[0].length)

/** Ganti istilah tambang dengan padanan Inggrisnya sebelum diterjemahkan. Istilah terpanjang didahulukan. */
export function applyGlossary(text) {
  const used = []
  for (const [id, en] of TERMS) {
    const pattern = new RegExp(`\\b${id}\\b`, 'gi')
    if (pattern.test(text)) { text = text.replace(pattern, en); used.push([id, en]) }
  }
  return { text, used }
}
/** Berapa istilah glosarium yang benar-benar muncul di hasil terjemahan. */
export const termsFound = (text, used) => used.filter(([, en]) => text.toLowerCase().includes(en)).length
export const fixTranslation = (text) => text.replace(/\bavalanches?\b/gi, 'landslide').replace(/\blandslides? of material\b/gi, 'landslide material').replace(/^[a-z]/, (c) => c.toUpperCase())

const RISK = {
  tinggi: ['tewas', 'meninggal', 'korban jiwa', 'fatal', 'longsor', 'landslide', 'runtuh', 'collapse', 'ledakan', 'explosion', 'kebocoran', 'bocor', 'leak', 'spill', 'pencemaran', 'mencemari', 'tercemar', 'pollution', 'force majeure', 'kahar'],
  sedang: ['kecelakaan', 'accident', 'incident', 'insiden', 'luka', 'injury', 'injuries', 'kebakaran', 'fire', 'terjebak', 'protes', 'blokade', 'memblokade', 'sanksi', 'sanction', 'penalty', 'denda', 'gugatan', 'lawsuit', 'penghentian', 'dihentikan', 'suspension', 'suspended', 'evakuasi', 'dievakuasi', 'evacuat', 'merkuri', 'sengketa'],
  rendah: ['penundaan', 'delay', 'kerugian', 'loss', 'impairment', 'penurunan', 'decline', 'risiko', 'risk', 'ketidakpastian', 'uncertaint', 'volatil'],
}
const WEIGHT = { tinggi: 3, sedang: 2, rendah: 1 }
const NEGATION = /\b(tidak ada|tanpa|nihil|no|without|zero)\s+(\S+\s+){0,2}$/i

/** Tandai kalimat yang memuat kata risiko. Kata yang dinegasikan ("tidak ada korban jiwa") dilewati. */
export function riskRadar(pages) {
  const found = [], score = {}
  for (const { page, text } of pages) for (const s of sentences(text)) {
    if (countWords(s) > 60) continue // isi tabel
    for (const [level, list] of Object.entries(RISK)) {
      const hits = list.filter((w) => [...s.matchAll(new RegExp(`\\b${w}`, 'gi'))].some((m) => !NEGATION.test(s.slice(0, m.index))))
      if (!hits.length) continue
      found.push({ page, level, words: hits, text: s })
      score[page] = (score[page] ?? 0) + WEIGHT[level]
      break
    }
  }
  const order = { tinggi: 0, sedang: 1, rendah: 2 }
  found.sort((a, b) => order[a.level] - order[b.level] || a.page - b.page)
  const total = Object.values(score).reduce((a, b) => a + b, 0)
  // Berita hanya beberapa kalimat, jadi ambangnya lebih rendah daripada laporan panjang.
  const [high, mid] = pages.length > 1 ? [12, 5] : [6, 2]
  return { found, total, level: total >= high ? 'TINGGI' : total >= mid ? 'SEDANG' : 'RENDAH' }
}

const INDICATORS = [
  ['Penjualan / pendapatan', /net sales|penjualan bersih|revenue|pendapatan/i],
  ['Laba bersih', /net income|net profit|laba bersih|profit for the period/i],
  ['EBITDA', /ebitda/i],
  ['Produksi emas', /\bgold\b.*\boz\b|ounces of gold|emas.*\bons\b/i],
  ['Produksi tembaga', /copper|tembaga/i],
  ['Katoda tembaga', /cathode|katoda/i],
  ['Harga', /\bharga\b|\bprice/i],
  ['Utang', /net debt|total debt|\butang|liabilit|obligasi|pinjaman/i],
  ['Belanja modal', /capex|capital expenditure|belanja modal/i],
  ['Biaya per unit', /unit .*cost|cash cost|biaya tunai|per tonne|per ton\b/i],
  ['Panduan / target', /guidance|target|panduan/i],
]
const NUMBER = /(US\$\s?\d[\d.,]*\d?(?:\s?(?:million|billion|juta|miliar|M|B)\b)?|Rp\s?\d[\d.,]*\d?(?:\s?(?:juta|miliar|triliun)\b)?|\d[\d.,]*(?:\s?(?:juta|miliar|triliun|ribu|million|billion))?\s?(?:%|(?:persen|dolar AS|koz|oz|ounces|ons|Mlbs|lbs|dmt|tonnes|tons|ton|MW|x|gram|hektare|meter|jam|hari|pekerja|perusahaan|tahun|bulan)\b))/gi

/** Kalimat pertama per indikator yang memuat angka beserta satuannya. Kalau tidak ada indikator, ambil semua angka. */
export function keyNumbers(pages) {
  const out = [], seen = new Set()
  const values = (s) => [...new Set([...s.matchAll(NUMBER)].map((m) => m[0].trim()))]
  // Kalimat yang sangat panjang di PDF biasanya isi tabel, jadi dilewati.
  const all = pages.flatMap(({ page, text }) => sentences(text).filter((s) => countWords(s) <= 60).map((s) => ({ page, text: s, values: values(s) }))).filter((s) => s.values.length)
  for (const [label, pattern] of INDICATORS) {
    const hit = all.find((s) => pattern.test(s.text) && !seen.has(s.text))
    if (hit) { seen.add(hit.text); out.push({ label, ...hit }) }
  }
  if (pages.length === 1) for (const s of all) if (!seen.has(s.text)) out.push({ label: 'Angka lain', ...s })
  return out
}

export const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
