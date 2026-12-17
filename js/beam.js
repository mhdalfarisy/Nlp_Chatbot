// Beam search untuk model terjemahan. Transformers.js hanya memilih satu kata terbaik di tiap langkah,
// padahal notebook membandingkan beberapa kemungkinan kalimat sekaligus. Hasilnya lebih tepat.

import { Tensor } from '../vendor/transformers.min.js'

const floats = (data, dims) => new Tensor('float32', data, dims).ort_tensor
const longs = (list, dims) => new Tensor('int64', BigInt64Array.from(list, BigInt), dims).ort_tensor

/** Ambil baris `rows` dari tensor berdimensi [batch, ...]. */
function take(tensor, rows) {
  const size = tensor.data.length / tensor.dims[0]
  const out = new Float32Array(size * rows.length)
  rows.forEach((r, i) => out.set(tensor.data.subarray(r * size, (r + 1) * size), i * size))
  return floats(out, [rows.length, ...tensor.dims.slice(1)])
}

/** Log peluang tiap kata untuk satu baris logits. */
function logSoftmax(row) {
  let max = -Infinity, sum = 0
  for (const x of row) if (x > max) max = x
  for (const x of row) sum += Math.exp(x - max)
  const shift = max + Math.log(sum)
  return row.map((x) => x - shift)
}

export async function beamSearch(tokenizer, model, text, width = 4) {
  const { input_ids } = tokenizer(text, { truncation: true, max_length: 512 })
  const length = input_ids.dims[1], mask = new Array(length).fill(1)
  const { last_hidden_state: hidden } = await model.sessions.model.run({ input_ids: input_ids.ort_tensor, attention_mask: longs(mask, [1, length]) })
  const decoder = model.sessions.decoder_model_merged
  const { decoder_start_token_id: start, eos_token_id: end, decoder_attention_heads: heads, d_model: size } = model.config
  const pastNames = decoder.inputNames.filter((n) => n.startsWith('past_key_values'))

  let beams = [{ ids: [start], score: 0 }], past = null
  const done = []
  for (let step = 1; step <= Math.min(200, length * 3 + 20); step++) {
    const n = beams.length
    const feeds = {
      input_ids: longs(beams.map((b) => b.ids.at(-1)), [n, 1]),
      encoder_attention_mask: longs(new Array(n * length).fill(1), [n, length]),
      encoder_hidden_states: take(hidden, new Array(n).fill(0)),
      use_cache_branch: new Tensor('bool', [past !== null], [1]).ort_tensor,
    }
    for (const name of pastNames) feeds[name] = past ? past[name] : floats(new Float32Array(0), [n, heads, 0, size / heads])
    const output = await decoder.run(feeds)

    const vocab = output.logits.dims[2], options = []
    beams.forEach((b, row) => {
      const logits = output.logits.data.slice(row * vocab, (row + 1) * vocab)
      logits[start] = -1e9
      logSoftmax(logits).forEach((p, id) => {
        const score = b.score + p
        if (options.length < 2 * width || score > options.at(-1).score) {
          options.push({ row, id, score })
          options.sort((x, y) => y.score - x.score)
          options.length = Math.min(options.length, 2 * width)
        }
      })
    })
    const next = []
    for (const { row, id, score } of options) {
      if (id === end) done.push({ ids: beams[row].ids.slice(1), score: score / beams[row].ids.length })
      else if (next.length < width) next.push({ row, ids: [...beams[row].ids, id], score })
    }
    if (done.length >= width && Math.max(...done.map((d) => d.score)) >= next[0].score / (step + 1)) break
    const rows = next.map((b) => b.row)
    // Bagian encoder tidak berubah setelah langkah pertama, jadi dipakai dari langkah sebelumnya.
    past = Object.fromEntries(pastNames.map((name) => [name, take(past && name.includes('.encoder.') ? past[name] : output[name.replace('past_key_values', 'present')], rows)]))
    beams = next
  }
  const best = (done.length ? done : beams.map((b) => ({ ids: b.ids.slice(1), score: b.score / b.ids.length }))).sort((a, b) => b.score - a.score)[0]
  return tokenizer.decode(best.ids, { skip_special_tokens: true }).trim()
}
