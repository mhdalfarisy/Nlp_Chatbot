// Grafik SVG kecil tanpa pustaka luar. Aturan: satu sumbu y, garis tipis, ujung batang membulat 4px di sisi data,
// celah 2px antarsegmen, tooltip saat disorot, dan tabel data di bawah setiap grafik.

const NS = 'http://www.w3.org/2000/svg'
export const SENT_WARNA = { negatif: 'var(--neg)', netral: 'var(--neu)', positif: 'var(--pos)' }
export const SENT = ['negatif', 'netral', 'positif']

const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
  parent?.appendChild(e)
  return e
}
export const fmt = (x, d = 0) => x == null || Number.isNaN(x) ? '–' : x.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
/** Jumlah garis bantu (3-5) yang membuat setiap langkah berupa angka bulat. */
const tickCount = (max) => [4, 5, 3].find((n) => { const s = max / n; return s % 10 ** Math.floor(Math.log10(s)) === 0 }) ?? 4
const niceMax = (v) => {
  const p = 10 ** Math.floor(Math.log10(v || 1))
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((m) => m >= v)
}

/** Batang dengan ujung membulat 4px hanya di sisi data (atas untuk kolom, kanan untuk batang mendatar). */
function bar(g, x, y, w, h, fill, round, dir = 'up') {
  if (w <= 0 || h <= 0) return null
  const r = round ? Math.min(2, w / 2, h) : 0
  const d = dir === 'up'
    ? `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
    : dir === 'down'
      ? `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`
      : `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`
  return el('path', { d, fill }, g)
}

function tooltip(host) {
  let tip = host.querySelector('.tip')
  if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; host.appendChild(tip) }
  return {
    show(html, x, y) {
      tip.innerHTML = html
      tip.hidden = false
      const hw = host.clientWidth, tw = tip.offsetWidth
      tip.style.left = Math.max(0, Math.min(hw - tw, x - tw / 2)) + 'px'
      tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + 'px'
    },
    hide() { tip.hidden = true },
  }
}

function frame(host, height) {
  host.classList.add('chart')
  host.querySelector('svg')?.remove()
  const width = Math.max(320, host.clientWidth || 640)
  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, role: 'img' })
  host.prepend(svg)
  return { svg, width }
}

export function legend(host, items) {
  const ul = document.createElement('ul')
  ul.className = 'legend'
  ul.innerHTML = items.map(([label, color]) => `<li><i style="background:${color}"></i>${label}</li>`).join('')
  host.before(ul)
}

export function table(host, head, rows, caption) {
  const det = document.createElement('details')
  det.className = 'table-view'
  det.innerHTML = `<summary>Lihat data dalam tabel</summary><div class="table-wrap"><table class="table">${caption ? `<caption>${caption}</caption>` : ''}
    <thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => i ? `<td class="num">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
  host.after(det)
}

/** Kolom bertumpuk per periode (jumlah judul per bulan, dipecah per sentimen). */
export function stackedColumns(host, rows, { x, keys, colors, label, height = 260 }) {
  const { svg, width } = frame(host, height)
  const m = { t: 12, r: 8, b: 28, l: 36 }
  const iw = width - m.l - m.r, ih = height - m.t - m.b
  const max = niceMax(Math.max(...rows.map((r) => keys.reduce((s, k) => s + r[k], 0))))
  const y = (v) => m.t + ih - (v / max) * ih
  const g = el('g', {}, svg)
  const nt = tickCount(max)
  for (let i = 0; i <= nt; i++) {
    const v = (max / nt) * i
    el('line', { x1: m.l, x2: width - m.r, y1: y(v), y2: y(v), class: i ? 'grid' : 'axis' }, g)
    el('text', { x: m.l - 6, y: y(v) + 4, class: 'tick', 'text-anchor': 'end' }, g).textContent = fmt(v)
  }
  const step = iw / rows.length, bw = Math.max(2, step - 2)
  const tip = tooltip(host)
  rows.forEach((r, i) => {
    let acc = 0
    const x0 = m.l + i * step + (step - bw) / 2
    const segs = keys.filter((k) => r[k] > 0)
    segs.forEach((k, j) => {
      const h = (r[k] / max) * ih
      const gap = j < segs.length - 1 ? 2 : 0
      bar(g, x0, y(acc + r[k]), bw, h - gap, colors[k], j === segs.length - 1)
      acc += r[k]
    })
    if (r[x].endsWith('-01')) el('text', { x: x0 + bw / 2, y: height - 8, class: 'tick', 'text-anchor': 'middle' }, g).textContent = r[x].slice(0, 4)
    const hit = el('rect', { x: m.l + i * step, y: m.t, width: step, height: ih, fill: 'transparent' }, g)
    hit.addEventListener('pointerenter', () => {
      hit.setAttribute('class', 'hover-band')
      tip.show(`<b>${label(r)}</b>${keys.map((k) => `<span><i style="background:${colors[k]}"></i>${k} ${fmt(r[k])}</span>`).join('')}<span>Total ${fmt(acc)}</span>`, x0 + bw / 2, y(acc))
    })
    hit.addEventListener('pointerleave', () => { hit.removeAttribute('class'); tip.hide() })
  })
}

/** Batang mendatar 100% bertumpuk (komposisi sentimen per aspek). */
export function stacked100(host, rows, { key, keys, colors }) {
  const rowH = 30, m = { t: 4, r: 48, b: 4, l: 150 }
  const height = m.t + m.b + rows.length * rowH
  const { svg, width } = frame(host, height)
  const iw = width - m.l - m.r
  const g = el('g', {}, svg)
  const tip = tooltip(host)
  rows.forEach((r, i) => {
    const total = keys.reduce((s, k) => s + r[k], 0)
    const y0 = m.t + i * rowH + 6, h = rowH - 12
    el('text', { x: m.l - 8, y: y0 + h / 2 + 4, class: 'label', 'text-anchor': 'end' }, g).textContent = r[key]
    let acc = 0
    const segs = keys.filter((k) => r[k] > 0)
    segs.forEach((k, j) => {
      const w = (r[k] / total) * iw
      bar(g, m.l + acc, y0, w - (j < segs.length - 1 ? 2 : 0), h, colors[k], j === segs.length - 1, 'right')
      acc += w
    })
    el('text', { x: width - m.r + 6, y: y0 + h / 2 + 4, class: 'tick' }, g).textContent = `n=${total}`
    const hit = el('rect', { x: 0, y: m.t + i * rowH, width, height: rowH, fill: 'transparent' }, g)
    hit.addEventListener('pointerenter', () => tip.show(`<b>${r[key]}</b>${keys.map((k) => `<span><i style="background:${colors[k]}"></i>${k} ${fmt(r[k])} (${fmt((r[k] / total) * 100)}%)</span>`).join('')}`, m.l + iw / 2, y0))
    hit.addEventListener('pointerleave', () => tip.hide())
  })
}

/** Titik dengan garis rentang (macro-F1 dan selang kepercayaan 95%). */
export function dotInterval(host, rows, { min = 0, max = 1, highlight }) {
  const rowH = 34, m = { t: 8, r: 56, b: 26, l: Math.min(340, 24 + 7 * Math.max(...rows.map((r) => r.name.length))) }
  const height = m.t + m.b + rows.length * rowH
  const { svg, width } = frame(host, height)
  const iw = width - m.l - m.r
  const x = (v) => m.l + ((v - min) / (max - min)) * iw
  const g = el('g', {}, svg)
  for (let v = min; v <= max + 1e-9; v += 0.2) {
    el('line', { x1: x(v), x2: x(v), y1: m.t, y2: height - m.b, class: v === min ? 'axis' : 'grid' }, g)
    el('text', { x: x(v), y: height - 8, class: 'tick', 'text-anchor': 'middle' }, g).textContent = fmt(v, 1)
  }
  const tip = tooltip(host)
  rows.forEach((r, i) => {
    const cy = m.t + i * rowH + rowH / 2
    const on = r.name === highlight
    el('text', { x: m.l - 10, y: cy + 4, class: on ? 'label strong' : 'label', 'text-anchor': 'end' }, g).textContent = r.name
    el('line', { x1: x(r.lo), x2: x(r.hi), y1: cy, y2: cy, class: 'interval' }, g)
    el('circle', { cx: x(r.v), cy, r: 5, fill: on ? 'var(--pos)' : 'var(--ink-2)', stroke: 'var(--surface)', 'stroke-width': 2 }, g)
    el('text', { x: width - m.r + 8, y: cy + 4, class: 'tick strong' }, g).textContent = fmt(r.v, 3)
    const hit = el('rect', { x: 0, y: cy - rowH / 2, width, height: rowH, fill: 'transparent' }, g)
    hit.addEventListener('pointerenter', () => tip.show(`<b>${r.name}</b><span>Macro-F1 ${fmt(r.v, 3)}</span><span>Rentang 95%: ${fmt(r.lo, 3)} – ${fmt(r.hi, 3)}</span>${r.extra ?? ''}`, x(r.v), cy - 6))
    hit.addEventListener('pointerleave', () => tip.hide())
  })
}

/** Matriks kebingungan: satu warna (biru tema), makin pekat makin banyak; diagonal = prediksi benar. */
export function heatmap(host, matrix, labels) {
  const n = labels.length
  const lebar = Math.max(320, host.clientWidth || 400)
  const kiri = 92, atas = 44
  const cell = Math.min(96, Math.floor((lebar - kiri - 16) / n))
  const { svg, width } = frame(host, atas + n * cell + 6)
  const x0 = Math.max(kiri, Math.round((width - n * cell) / 2 + kiri / 3))
  const g = el('g', {}, svg)
  const max = Math.max(...matrix.flat())
  el('text', { x: x0 + (n * cell) / 2, y: 12, class: 'axis-title', 'text-anchor': 'middle' }, g).textContent = 'PREDIKSI MODEL →'
  el('text', { x: 0, y: 0, class: 'axis-title', 'text-anchor': 'middle', transform: `translate(${Math.max(14, x0 - 76)},${atas + (n * cell) / 2}) rotate(-90)` }, g).textContent = 'LABEL SEBENARNYA →'
  labels.forEach((l, j) => { el('text', { x: x0 + j * cell + cell / 2, y: atas - 10, class: 'tick', 'text-anchor': 'middle' }, g).textContent = l })
  matrix.forEach((row, i) => {
    el('text', { x: x0 - 10, y: atas + i * cell + cell / 2 + 4, class: 'tick', 'text-anchor': 'end' }, g).textContent = labels[i]
    row.forEach((v, j) => {
      const a = v ? 0.12 + 0.88 * (v / max) : 0
      const rect = el('rect', { x: x0 + j * cell + 2, y: atas + i * cell + 2, width: cell - 4, height: cell - 4, rx: 2, fill: v ? 'var(--pos)' : 'var(--grid)', 'fill-opacity': v ? a.toFixed(2) : 0.5 }, g)
      if (i === j) { rect.setAttribute('stroke', 'var(--gold)'); rect.setAttribute('stroke-width', 1.5); rect.setAttribute('stroke-opacity', 0.7) }
      el('text', { x: x0 + j * cell + cell / 2, y: atas + i * cell + cell / 2 + 5, 'text-anchor': 'middle', class: 'cell', fill: a > 0.55 ? '#ffffff' : 'var(--ink-1)' }, g).textContent = v
    })
  })
}

/**
 * Dua panel bersumbu x sama (tanpa sumbu y ganda): harga penutupan mingguan (garis) dan
 * skor sentimen mingguan (kolom positif ke atas, negatif ke bawah). Garis bantu disorot bersamaan.
 */
export function priceAndSentiment(host, rows, { skor }) {
  const height = 380, m = { t: 14, r: 12, b: 26, l: 52 }, gap = 34
  const { svg, width } = frame(host, height)
  const iw = width - m.l - m.r
  const h1 = 190, h2 = height - m.t - m.b - h1 - gap
  const x = (i) => m.l + (i + 0.5) * (iw / rows.length)
  const prices = rows.map((r) => r.close)
  const pmax = niceMax(Math.max(...prices)), pmin = 0
  const yp = (v) => m.t + h1 - ((v - pmin) / (pmax - pmin)) * h1
  const top2 = m.t + h1 + gap
  const ys = (v) => top2 + h2 / 2 - v * (h2 / 2)
  const g = el('g', {}, svg)
  const nt = tickCount(pmax)
  for (let i = 0; i <= nt; i++) {
    const v = (pmax / nt) * i
    el('line', { x1: m.l, x2: width - m.r, y1: yp(v), y2: yp(v), class: i ? 'grid' : 'axis' }, g)
    el('text', { x: m.l - 6, y: yp(v) + 4, class: 'tick', 'text-anchor': 'end' }, g).textContent = fmt(v)
  }
  el('text', { x: m.l, y: m.t - 2, class: 'tick strong' }, g).textContent = 'Harga penutupan AMMN (Rp)'
  el('path', { d: rows.map((r, i) => `${i ? 'L' : 'M'}${x(i)},${yp(r.close)}`).join(''), class: 'line', stroke: 'var(--copper)' }, g)
  for (const v of [-1, 0, 1]) {
    el('line', { x1: m.l, x2: width - m.r, y1: ys(v), y2: ys(v), class: v ? 'grid' : 'axis' }, g)
    el('text', { x: m.l - 6, y: ys(v) + 4, class: 'tick', 'text-anchor': 'end' }, g).textContent = fmt(v)
  }
  el('text', { x: m.l, y: top2 - 8, class: 'tick strong' }, g).textContent = 'Skor sentimen mingguan (−1 sampai +1)'
  const bw = Math.max(1, iw / rows.length - 1)
  rows.forEach((r, i) => {
    const v = r[skor]
    if (v == null) return
    const up = v >= 0
    bar(g, x(i) - bw / 2, up ? ys(v) : ys(0), bw, Math.abs(ys(v) - ys(0)), up ? 'var(--pos)' : 'var(--neg)', bw > 6, up ? 'up' : 'down')
  })
  rows.forEach((r, i) => { if (r.minggu.slice(5, 7) === '01' && Number(r.minggu.slice(8)) <= 7) el('text', { x: x(i), y: height - 8, class: 'tick', 'text-anchor': 'middle' }, g).textContent = r.minggu.slice(0, 4) })
  const cross = el('line', { y1: m.t, y2: height - m.b, class: 'crosshair', visibility: 'hidden' }, g)
  const dot = el('circle', { r: 4, fill: 'var(--ink-1)', stroke: 'var(--surface)', 'stroke-width': 2, visibility: 'hidden' }, g)
  const tip = tooltip(host)
  const hit = el('rect', { x: m.l, y: m.t, width: iw, height: height - m.t - m.b, fill: 'transparent' }, g)
  hit.addEventListener('pointermove', (e) => {
    const box = svg.getBoundingClientRect()
    const px = (e.clientX - box.left) * (width / box.width)
    const i = Math.max(0, Math.min(rows.length - 1, Math.floor((px - m.l) / (iw / rows.length))))
    const r = rows[i]
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible')
    dot.setAttribute('cx', x(i)); dot.setAttribute('cy', yp(r.close)); dot.setAttribute('visibility', 'visible')
    tip.show(`<b>Minggu ${r.minggu}</b><span>Harga Rp${fmt(r.close)}</span><span>Return ${fmt(r.return, 1)}%</span><span>Skor sentimen ${r[skor] == null ? 'tidak ada berita' : fmt(r[skor], 2)}</span><span>${fmt(r.n)} judul</span>`, x(i), m.t + 40)
  })
  hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); tip.hide() })
}

/** Batang peluang mendatar untuk hasil "Coba sendiri". */
export function probBars(rows, colorOf) {
  return `<ul class="probs">${rows.map((r) => `<li><span>${r.label}</span><i><b style="width:${(r.p * 100).toFixed(1)}%;background:${colorOf(r.label)}"></b></i><em>${fmt(r.p * 100)}%</em></li>`).join('')}</ul>`
}
