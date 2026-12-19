// TF-IDF + Logistic Regression yang sama dengan scikit-learn, dijalankan di browser.
// Mengikuti TfidfVectorizer: huruf kecil, token \w\w+, n-gram kata 1-2, n-gram karakter 3-5 per kata (char_wb),
// tf sublinear (1 + ln tf), idf dari data latih, normalisasi L2 per vektor, lalu kedua vektor digabung.

const WORD = /[\p{L}\p{N}_]{2,}/gu

function wordGrams(text, [lo, hi]) {
  const tokens = text.toLowerCase().match(WORD) ?? []
  const out = []
  for (let n = lo; n <= hi; n++) for (let i = 0; i + n <= tokens.length; i++) out.push(tokens.slice(i, i + n).join(' '))
  return out
}

function charGrams(text, [lo, hi]) {
  const out = []
  for (const w of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    const word = ` ${w} `
    for (let n = lo; n <= hi; n++) {
      let offset = 0
      out.push(word.slice(offset, offset + n))
      while (offset + n < word.length) { offset++; out.push(word.slice(offset, offset + n)) }
      if (offset === 0) break // kata lebih pendek dari n
    }
  }
  return out
}

export class Model {
  constructor(json) {
    this.json = json
    let start = 0
    this.vectors = json.vektor.map((v) => {
      const index = new Map(v.terms.map((t, i) => [t, i]))
      const part = { ...v, index, start }
      start += v.terms.length
      return part
    })
  }

  /** Fitur jarang: Map indeks global -> nilai, plus daftar istilah yang dipakai. */
  features(text) {
    const feats = new Map()
    for (const v of this.vectors) {
      const grams = v.analyzer === 'char_wb' ? charGrams(text, v.ngram) : wordGrams(text, v.ngram)
      const counts = new Map()
      for (const g of grams) if (v.index.has(g)) counts.set(g, (counts.get(g) ?? 0) + 1)
      const vals = [...counts].map(([g, c]) => [v.start + v.index.get(g), (1 + Math.log(c)) * v.idf[v.index.get(g)], g, v.analyzer])
      const norm = Math.hypot(...vals.map((x) => x[1])) || 1
      for (const [i, x, g, a] of vals) feats.set(i, { x: x / norm, term: g, analyzer: a })
    }
    return feats
  }

  predict(text, task) {
    const t = this.json.tugas[task]
    const feats = this.features(text)
    const logits = t.bobot.map((w, k) => t.bias[k] + [...feats].reduce((s, [i, f]) => s + w[i] * f.x, 0))
    const max = Math.max(...logits)
    const exp = logits.map((z) => Math.exp(z - max))
    const sum = exp.reduce((a, b) => a + b, 0)
    const probs = t.kelas.map((label, k) => ({ label, p: exp[k] / sum })).sort((a, b) => b.p - a.p)
    // Kontribusi kata (bukan potongan karakter) ke kelas teratas, untuk menjelaskan keputusan
    const top = t.kelas.indexOf(probs[0].label)
    const words = [...feats].filter(([, f]) => f.analyzer === 'word')
      .map(([i, f]) => ({ term: f.term, w: t.bobot[top][i] * f.x })).filter((c) => Math.abs(c.w) > 0.02)
      .sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 6)
    return { label: probs[0].label, probs, words }
  }
}
