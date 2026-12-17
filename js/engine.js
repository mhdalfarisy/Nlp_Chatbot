// Jembatan ke worker model, plus pencarian dan klasifikasi berbasis embedding.

import { reactive } from '../vendor/vue.js'

// Ukuran unduhan (MB) dipakai untuk menampilkan kemajuan.
export const models = reactive({
  embed: { label: 'Pencarian dan klasifikasi', name: 'MiniLM multilingual', mb: 36, state: 'idle', bytes: 0 },
  qa: { label: 'Tanya jawab', name: 'XLM-RoBERTa QA', mb: 115, state: 'idle', bytes: 0 },
  'id-en': { label: 'Terjemahan ID ke EN', name: 'opus-mt-id-en', mb: 103, state: 'idle', bytes: 0 },
  'en-id': { label: 'Terjemahan EN ke ID', name: 'opus-mt-en-id', mb: 103, state: 'idle', bytes: 0 },
})
export const batch = reactive({ done: 0, total: 0 })

let worker
const waiting = new Map()
function start() {
  worker = new Worker(new URL('./worker.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => {
    if (data.model) {
      const m = models[data.model]
      if (data.state) m.state = data.state
      if (data.bytes) m.bytes = data.bytes
    } else if (data.batch) Object.assign(batch, data.batch)
    else {
      const { resolve, reject } = waiting.get(data.id)
      waiting.delete(data.id)
      data.error ? reject(new Error(data.error)) : resolve(data.result)
    }
  }
  worker.onerror = (e) => {
    for (const { reject } of waiting.values()) reject(new Error(e.message || 'Mesin model gagal dijalankan'))
    waiting.clear()
    worker = null
  }
}
let next = 0
function run(job, payload) {
  if (!worker) start()
  Object.assign(batch, { done: 0, total: 0 })
  return new Promise((resolve, reject) => {
    waiting.set(++next, { resolve, reject })
    worker.postMessage({ id: next, job, payload })
  })
}

export const embed = (texts) => run('embed', { texts })
export const answer = (question, contexts) => run('answer', { question, contexts })
export const translate = (direction, sentences) => run('translate', { direction, sentences })

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }
export { dot }

const tokens = (text) => new Set(text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])
/** Pencarian gabungan: kemiripan makna ditambah kecocokan kata. Kata yang jarang muncul (misalnya nama) bernilai lebih besar. */
export function search(query, vector, items, k = 3) {
  const texts = items.map((item) => tokens(item.text))
  const weights = [...tokens(query)].map((w) => [w, Math.log(1 + texts.length / (1 + texts.filter((t) => t.has(w)).length))])
  const total = weights.reduce((sum, [, v]) => sum + v, 0) || 1
  return items
    .map((item, i) => ({ ...item, score: dot(vector, item.vector) + 0.6 * weights.reduce((sum, [w, v]) => sum + (texts[i].has(w) ? v : 0), 0) / total }))
    .sort((a, b) => b.score - a.score).slice(0, k)
}

/** Logistic Regression yang dilatih dari 48 artikel MineBrief-Bench. */
export function classify(vector, { classes, weights, bias }) {
  const logits = weights.map((w, i) => dot(w, vector) + bias[i])
  const max = Math.max(...logits)
  const exp = logits.map((x) => Math.exp(x - max))
  const sum = exp.reduce((a, b) => a + b, 0)
  return classes.map((label, i) => ({ label, p: exp[i] / sum })).sort((a, b) => b.p - a.p)
}

/** Pilih kalimat yang paling dekat dengan pusat makna dokumen, dengan bobot posisi, tanpa kalimat yang berulang. */
export function pickSentences(items, n) {
  const center = new Float32Array(items[0].vector.length)
  for (const { vector } of items) for (let i = 0; i < center.length; i++) center[i] += vector[i] / items.length
  const norm = Math.hypot(...center) + 1e-9
  const ranked = items.map((item, order) => ({ ...item, order, score: dot(item.vector, center) / norm + 0.25 * item.position })).sort((a, b) => b.score - a.score)
  const picked = []
  for (const s of ranked) {
    if (picked.every((p) => dot(p.vector, s.vector) < 0.8)) picked.push(s)
    if (picked.length >= n) break
  }
  return picked.sort((a, b) => a.order - b.order)
}
