// Agen chatbot: router memilih alat, lalu tiap alat dijalankan dan dicatat langkahnya.

import { answer, classify, dot, embed, pickSentences, search, translate } from './engine.js'
import { applyGlossary, countWords, fixTranslation, keyNumbers, language, passages, riskRadar, sentences, termsFound } from './nlp.js'
import { EXAMPLES, TOOLS, route, subject } from './router.js'

const decode = (b64) => {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  return new Float32Array(raw.buffer)
}

let data
/** Berita contoh, vektornya, dan bobot klasifikasi. Dihitung sekali dengan model yang sama. */
export async function loadData() {
  data ??= fetch(new URL('../data/berita.json', import.meta.url)).then((r) => {
    if (!r.ok) throw new Error('Data berita gagal dimuat')
    return r.json()
  }).then(({ news, classifier }) => ({
    news: news.map((a, i) => ({
      id: `berita-${i}`, kind: 'berita', title: a.title, category: a.category, lang: 'id', pages: [{ page: 1, text: a.text }], words: countWords(a.text),
      passages: a.passages.map((p) => ({ page: 1, text: p.text, vector: decode(p.vector) })),
    })),
    classifier: { classes: classifier.classes, weights: classifier.weights.map(decode), bias: classifier.bias },
  })).catch((error) => { data = null; throw error })
  return data
}

export function makeDocument(kind, title, pages, total = pages.length) {
  const text = pages.map((p) => p.text).join('\n')
  return { id: `${kind}-${Date.now()}`, kind, title, pages, total, lang: language(text), words: countWords(text), passages: null, category: null }
}

// Di bawah nilai ini jawaban model dianggap tidak meyakinkan (diatur dari data uji).
export const MIN_SCORE = 0.04

/** Temukan kalimat yang memuat jawaban, supaya pengguna bisa memeriksa sumbernya. */
export function locate(context, found) {
  const pattern = found.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*')
  const m = pattern && new RegExp(pattern).exec(context)
  if (!m) return { before: '', hit: found, after: '' }
  let a = m.index, b = a + m[0].length
  while (a > 0 && /[\p{L}\p{N}$]/u.test(context[a - 1]) && /[\p{L}\p{N}$]/u.test(context[a])) a--
  while (b < context.length && /[\p{L}\p{N}%]/u.test(context[b]) && /[\p{L}\p{N}.,]/u.test(context[b - 1])) b++
  const starts = [...context.slice(0, a).matchAll(/[.!?]\s+(?=[A-Z0-9"“(])|[•▪●]\s*|\so\s+(?=[A-Z])/g)]
  const from = starts.length ? starts.at(-1).index + starts.at(-1)[0].length : 0
  const rest = /[.!?](?=\s+[A-Z0-9"“(•▪●]|$)|\s*[•▪●]|\so\s+(?=[A-Z])/.exec(context.slice(b))
  const to = rest ? b + rest.index + (/^[.!?]/.test(rest[0]) ? 1 : 0) : context.length
  const clip = (s, n, end) => s.length <= n ? s : end ? s.slice(0, n).replace(/\s\S*$/, '') + '…' : '…' + s.slice(-n).replace(/^\S*\s/, '')
  return { before: clip(context.slice(from, a), 220), hit: context.slice(a, b).replace(/[\s,;:]+$/, ''), after: clip(context.slice(b, to), 220, true) }
}

/** Terjemahan Indonesia ke Inggris dengan glosarium. Kalau istilahnya malah hilang, kalimat aslinya dicoba dan yang lebih tepat dipakai. */
export async function translateGlossary(list) {
  const input = list.map(applyGlossary)
  const texts = (await translate('id-en', input.map((g) => g.text))).map(fixTranslation)
  const lost = input.flatMap((g, i) => termsFound(texts[i], g.used) < g.used.length ? [i] : [])
  if (lost.length) {
    const plain = (await translate('id-en', lost.map((i) => list[i]))).map(fixTranslation)
    lost.forEach((i, n) => { if (termsFound(plain[n], input[i].used) >= termsFound(texts[i], input[i].used)) texts[i] = plain[n] })
  }
  return { texts, used: [...new Map(input.flatMap((g, i) => g.used.filter((u) => termsFound(texts[i], [u]))))] }
}

const pageLabel = (doc, page) => doc.kind === 'pdf' ? `${doc.title}, halaman ${page}` : doc.title

/**
 * Jalankan satu pesan. `reply` adalah pesan bot yang reaktif: { steps, blocks }.
 * `scope` adalah dokumen aktif atau null untuk semua berita contoh. `memory.last` adalah berita terakhir yang dibahas.
 */
export async function run(text, scope, memory, reply) {
  const { news, classifier } = await loadData()
  const say = (block) => { reply.blocks.push(block) }
  const step = async (label, model, work) => {
    const item = { label, model, state: 'run', detail: '', ms: 0 }
    reply.steps.push(item)
    const live = reply.steps.at(-1), t = performance.now()
    try {
      const { result, detail } = await work()
      Object.assign(live, { state: 'done', detail, ms: performance.now() - t })
      return result
    } catch (error) {
      Object.assign(live, { state: 'error', detail: error.message, ms: performance.now() - t })
      throw error
    }
  }

  // "terjemahkan: <kalimat>" menerjemahkan kalimat itu saja.
  const direct = /^\s*(?:tolong\s+)?(?:terjemah\w*|translate)[^:\n]{0,40}:\s*([\s\S]{8,})/i.exec(text)
  if (direct) return translateText(direct[1].trim())

  const plan = await step('Router intent', 'Aturan kata kunci, lalu kemiripan makna', async () => {
    let p = route(text)
    if (!p) {
      const names = Object.keys(EXAMPLES), list = names.flatMap((n) => EXAMPLES[n].map((s) => [n, s]))
      const [q, ...vectors] = await embed([text, ...list.map(([, s]) => s)])
      const best = list.map(([n], i) => ({ n, score: dot(q, vectors[i]) })).sort((a, b) => b.score - a.score)[0]
      p = best.score >= 0.6 ? { chain: [best.n], method: `kemiripan makna ${best.score.toFixed(2)}` } : { chain: ['tanya'], method: 'tidak ada perintah, jadi dianggap pertanyaan' }
    }
    return { result: p, detail: `${p.chain.map((c) => TOOLS[c]?.label ?? 'Sapaan').join(' → ')} (${p.method})` }
  })
  const { chain } = plan

  if (chain[0] === 'sapa') return say({ type: 'text', text: 'Halo! Saya MineBrief, asisten untuk berita dan laporan tambang. Tanyakan sesuatu, atau pilih salah satu contoh di bawah.' })
  if (chain[0] === 'terima') return say({ type: 'text', text: 'Sama-sama. Ada lagi yang ingin dicari?' })
  if (chain[0] === 'bantuan') return say({ type: 'help' })
  if (chain[0] === 'daftar') return listNews()
  if (chain[0] === 'tanya') return ask()

  const doc = scope ?? await resolve()
  if (!doc) return
  if (!scope) { memory.last = doc; say({ type: 'about', title: doc.title }) }

  const result = {}
  for (const tool of chain) {
    if (tool === 'klasifikasi') await classifyDocument(doc)
    if (tool === 'risiko') await risk(doc)
    if (tool === 'angka') await numbers(doc)
    if (tool === 'ringkas') { result.summary = await summary(doc); if (!chain.includes('terjemah')) say({ type: 'summary', title: 'Ringkasan', items: result.summary, pdf: doc.kind === 'pdf' }) }
    if (tool === 'terjemah') {
      const short = doc.pages.length === 1 && sentences(doc.pages[0].text).length <= 14
      const items = result.summary ?? (short ? sentences(doc.pages[0].text).map((s) => ({ page: 1, text: s })) : await summary(doc))
      await bilingual(doc, items, result.summary ? 'Ringkasan' : short ? 'Terjemahan' : 'Terjemahan ringkasan', !result.summary && !short)
    }
  }

  async function index(doc) {
    if (doc.passages) return doc.passages
    return step('Potong dan ubah ke vektor', 'MiniLM multilingual', async () => {
      const parts = passages(doc.pages)
      if (!parts.length) throw new Error('Dokumen ini tidak memuat teks yang bisa dibaca')
      const vectors = await embed(parts.map((p) => p.text))
      doc.passages = parts.map((p, i) => ({ ...p, vector: vectors[i] }))
      return { result: doc.passages, detail: `${parts.length} potongan, masing-masing 384 angka` }
    })
  }

  async function ask() {
    const items = scope ? (await index(scope)).map((p) => ({ ...p, doc: scope })) : news.flatMap((d) => d.passages.map((p) => ({ ...p, doc: d })))
    const top = await step('Cari bagian yang relevan', 'MiniLM multilingual', async () => {
      const [q] = await embed([text])
      const hits = search(text, q, items)
      return { result: hits, detail: `3 dari ${items.length} potongan terpilih` }
    })
    const candidates = await step('Baca dan ambil jawaban', 'XLM-RoBERTa QA', async () => {
      const found = await answer(text, top.map((p) => p.text))
      const list = found.map((f, i) => ({ ...f, part: top[i], source: pageLabel(top[i].doc, top[i].page), similarity: top[i].score }))
      return { result: list, detail: `Keyakinan tertinggi ${(Math.max(...list.map((c) => c.score)) * 100).toFixed(0)}%` }
    })
    const best = candidates.filter((c) => c.text).sort((a, b) => b.score - a.score)[0]
    const sure = best && best.score >= MIN_SCORE
    const shown = sure ? best : candidates[0]
    if (!scope) memory.last = shown.part.doc
    say({
      type: 'answer', sure, score: shown.score, source: shown.source, doc: scope ? null : shown.part.doc,
      ...(sure ? locate(shown.part.text, shown.text) : { before: shown.part.text.slice(0, 320) + (shown.part.text.length > 320 ? '…' : ''), hit: '', after: '' }),
      candidates: candidates.map((c) => ({ text: c.text, score: c.score, similarity: c.similarity, source: c.source })),
    })
  }

  async function resolve() {
    const words = subject(text)
    if (words) {
      return step('Cari berita yang dimaksud', 'MiniLM multilingual', async () => {
        const [q] = await embed([words])
        const [hit] = search(words, q, news.map((d) => ({ doc: d, text: d.title + ' ' + d.pages[0].text, vector: d.passages[0].vector })), 1)
        return { result: hit.doc, detail: hit.doc.title }
      })
    }
    if (memory.last) return memory.last
    say({ type: 'text', text: 'Berita mana yang dimaksud? Sebutkan topiknya, misalnya "ringkas berita longsor", atau pilih dokumen dulu.' })
    say({ type: 'news', items: news.filter((_, i) => [8, 16, 24, 41].includes(i)) })
    return null
  }

  async function listNews() {
    const words = subject(text)
    if (!words) {
      const groups = {}
      for (const d of news) (groups[d.category] ??= []).push(d)
      say({ type: 'text', text: `Ada ${news.length} berita contoh dalam ${Object.keys(groups).length} kategori. Ini satu dari tiap kategori:` })
      return say({ type: 'news', items: Object.values(groups).map((g) => g[0]) })
    }
    const hits = await step('Cari berita', 'MiniLM multilingual', async () => {
      const [q] = await embed([words])
      const list = search(words, q, news.map((d) => ({ doc: d, text: d.title + ' ' + d.pages[0].text, vector: d.passages[0].vector })), 5)
      return { result: list.map((h) => h.doc), detail: `5 teratas dari ${news.length} berita` }
    })
    say({ type: 'text', text: `Berita yang paling dekat dengan "${words}":` })
    say({ type: 'news', items: hits })
  }

  async function summary(doc) {
    const items = doc.pages.flatMap(({ page, text: t }) => sentences(t).filter((s) => { const n = countWords(s); return n >= 8 && n <= 60 && !/\.{4,}/.test(s) })
      .map((s) => ({ page, text: s, position: 1 / (1 + 0.15 * (page - 1)) }))).slice(0, 220)
    if (!items.length) throw new Error('Tidak ada kalimat utuh yang bisa diringkas')
    // Pada berita, kalimat awal biasanya memuat inti berita.
    if (doc.pages.length === 1) items.forEach((s, i) => { s.position = 1 / (1 + 0.5 * i) })
    return step('Pilih kalimat inti', 'MiniLM multilingual', async () => {
      const vectors = await embed(items.map((s) => s.text))
      const picked = pickSentences(items.map((s, i) => ({ ...s, vector: vectors[i] })), doc.pages.length > 1 ? 5 : 2)
      return { result: picked.map(({ page, text: t }) => ({ page, text: t })), detail: `${picked.length} dari ${items.length} kalimat` }
    })
  }

  async function bilingual(doc, items, title, fromSummary) {
    const direction = doc.lang === 'en' ? 'en-id' : 'id-en'
    const { texts, used } = await translated(direction, items.map((s) => s.text))
    say({ type: 'bilingual', title, direction, used, fromSummary, pdf: doc.kind === 'pdf', items: items.map((s, i) => ({ ...s, other: texts[i] })) })
  }

  async function translated(direction, list) {
    return step('Terjemahkan', direction === 'en-id' ? 'opus-mt-en-id' : 'Glosarium tambang + opus-mt-id-en', async () => {
      const result = direction === 'en-id' ? { texts: await translate(direction, list), used: [] } : await translateGlossary(list)
      return { result, detail: `${list.length} kalimat${result.used.length ? `, ${result.used.length} istilah dari glosarium` : ''}` }
    })
  }

  async function translateText(source) {
    const direction = language(source) === 'en' ? 'en-id' : 'id-en'
    const list = source.split(/(?<=[.!?])\s+/).filter((s) => s.trim())
    const { texts, used } = await translated(direction, list)
    say({ type: 'bilingual', title: 'Terjemahan', direction, used, items: list.map((s, i) => ({ text: s, other: texts[i] })) })
  }

  async function classifyDocument(doc) {
    if (doc.kind === 'pdf' && doc.pages.length > 1) return say({ type: 'map', pages: await pageMap(doc) })
    const top = await step('Klasifikasi', 'MiniLM + Logistic Regression', async () => {
      const vector = doc.passages?.length === 1 ? doc.passages[0].vector : (await embed([doc.title + '. ' + doc.pages[0].text]))[0]
      const list = classify(vector, classifier)
      return { result: list, detail: `${list[0].label} ${(list[0].p * 100).toFixed(0)}%` }
    })
    say({ type: 'category', items: top.slice(0, 3) })
  }

  async function pageMap(doc) {
    doc.map ??= await step('Klasifikasi tiap halaman', 'MiniLM + Logistic Regression', async () => {
      const pages = doc.pages.filter((p) => countWords(p.text) >= 20)
      const vectors = await embed(pages.map((p) => p.text.slice(0, 2000)))
      const map = pages.map((p, i) => ({ page: p.page, ...classify(vectors[i], classifier)[0] }))
      return { result: map, detail: `${map.length} halaman berteks` }
    })
    return doc.map
  }

  async function risk(doc) {
    const radar = await step('Radar risiko', 'Kamus kata risiko dua bahasa', async () => {
      const r = riskRadar(doc.pages)
      return { result: r, detail: `${r.found.length} kalimat ditandai, skor ${r.total}` }
    })
    say({ type: 'risk', ...radar, pdf: doc.kind === 'pdf' })
  }

  async function numbers(doc) {
    const list = await step('Ambil angka kunci', 'Pola angka dan satuan', async () => {
      const r = keyNumbers(doc.pages)
      return { result: r, detail: `${r.length} temuan` }
    })
    say(list.length ? { type: 'numbers', items: list, pdf: doc.kind === 'pdf' } : { type: 'text', text: 'Tidak ada angka bersatuan yang ditemukan di dokumen ini.' })
  }
}
