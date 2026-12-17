// Menjalankan semua model di latar belakang supaya halaman tidak macet.

import { AutoModel, AutoModelForQuestionAnswering, AutoModelForSeq2SeqLM, AutoTokenizer, env } from '../vendor/transformers.min.js'
import { beamSearch } from './beam.js'

env.allowRemoteModels = false
env.allowLocalModels = true
// Harus berupa path, bukan URL lengkap: library hanya mengecek berkas lokal kalau alamatnya path.
env.localModelPath = new URL('../models/', import.meta.url).pathname
env.cacheKey = 'minebrief-model-v1' // ganti angkanya kalau isi folder models berubah
env.backends.onnx.wasm.wasmPaths = new URL('../vendor/ort/', import.meta.url).href

const loaded = {}

/** Muat model sekali saja, sambil mengirim kemajuan unduhan. */
function load(name, create) {
  loaded[name] ??= (async () => {
    const files = {}
    const progress_callback = (p) => {
      if (p.status !== 'progress' || !p.file.includes('onnx')) return
      files[p.file] = p.loaded
      self.postMessage({ model: name, bytes: Object.values(files).reduce((a, b) => a + b, 0) })
    }
    self.postMessage({ model: name, state: 'loading' })
    const result = await create({ dtype: 'q8', device: 'wasm', progress_callback })
    self.postMessage({ model: name, state: 'ready' })
    return result
  })().catch((error) => {
    delete loaded[name]
    self.postMessage({ model: name, state: 'error' })
    throw error
  })
  return loaded[name]
}

const embedder = () => load('embed', async (o) => ({ tokenizer: await AutoTokenizer.from_pretrained('embed'), model: await AutoModel.from_pretrained('embed', o) }))
const reader = () => load('qa', async (o) => ({ tokenizer: await AutoTokenizer.from_pretrained('qa'), model: await AutoModelForQuestionAnswering.from_pretrained('qa', { ...o, use_external_data_format: true }) }))
const translator = (direction) => load(direction, async (o) => ({ tokenizer: await AutoTokenizer.from_pretrained(`opus-mt-${direction}`), model: await AutoModelForSeq2SeqLM.from_pretrained(`opus-mt-${direction}`, o) }))

const BATCH = 8
async function embed({ texts }) {
  const { tokenizer, model } = await embedder()
  const out = []
  for (let i = 0; i < texts.length; i += BATCH) {
    const inputs = tokenizer(texts.slice(i, i + BATCH), { padding: true, truncation: true, max_length: 128 })
    const { last_hidden_state: h } = await model(inputs)
    const [rows, length, size] = h.dims
    const mask = inputs.attention_mask.data
    for (let r = 0; r < rows; r++) {
      const v = new Float32Array(size)
      for (let t = 0; t < length; t++) if (Number(mask[r * length + t])) for (let d = 0; d < size; d++) v[d] += h.data[(r * length + t) * size + d]
      const norm = Math.hypot(...v)
      out.push(v.map((x) => x / norm))
    }
    if (texts.length > BATCH) self.postMessage({ batch: { done: Math.min(i + BATCH, texts.length), total: texts.length } })
  }
  return out
}

/** Cari jawaban di tiap potongan. "none" adalah peluang bahwa potongan itu tidak memuat jawaban. */
async function answer({ question, contexts }) {
  const { tokenizer, model } = await reader()
  const out = []
  for (const context of contexts) {
    const inputs = tokenizer(question, { text_pair: context, truncation: true, max_length: 512 })
    const ids = Array.from(inputs.input_ids.data, Number)
    const { start_logits, end_logits } = await model(inputs)
    const from = ids.indexOf(2) + 2
    const until = ids.lastIndexOf(2)
    const probabilities = (logits) => {
      const p = new Float64Array(ids.length)
      let max = logits[0], sum = 0
      for (let i = from; i < until; i++) max = Math.max(max, logits[i])
      for (let i = 0; i < until; i++) if (i === 0 || i >= from) sum += p[i] = Math.exp(logits[i] - max)
      return p.map((x) => x / sum)
    }
    const s = probabilities(start_logits.data), e = probabilities(end_logits.data)
    let best = { score: 0, a: from, b: from }
    for (let a = from; a < until; a++) for (let b = a; b < Math.min(a + 30, until); b++) if (s[a] * e[b] > best.score) best = { score: s[a] * e[b], a, b }
    out.push({ text: tokenizer.decode(ids.slice(best.a, best.b + 1), { skip_special_tokens: true }).trim(), score: best.score, none: s[0] * e[0] })
  }
  return out
}

async function translate({ direction, sentences }) {
  const { tokenizer, model } = await translator(direction)
  const out = []
  for (const s of sentences) {
    out.push(await beamSearch(tokenizer, model, s))
    self.postMessage({ batch: { done: out.length, total: sentences.length } })
  }
  return out
}

const JOBS = { embed, answer, translate }
let queue = Promise.resolve()
self.onmessage = ({ data: { id, job, payload } }) => {
  queue = queue.then(async () => {
    try { self.postMessage({ id, result: await JOBS[job](payload) }) } catch (error) { self.postMessage({ id, error: String(error?.message ?? error) }) }
  })
}
