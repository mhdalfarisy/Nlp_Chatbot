// Website hasil penelitian. Semua angka dibaca dari aset/situs.json (dibuat oleh penelitian/ekspor_web.py).

import { SENT, SENT_WARNA, dotInterval, fmt, heatmap, legend, priceAndSentiment, probBars, stacked100, stackedColumns, table } from './grafik.js'
import { Model } from './model.js'

const main = document.getElementById('isi')
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const chip = (s) => `<span class="chip chip--${s}">${s}</span>`
const pct = (x, d = 0) => fmt(x * 100, d) + '%'
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const tgl = (s) => { const [y, m, d] = s.split('-'); return `${Number(d)} ${BULAN[m - 1]} ${y}` }
const tglPendek = (s) => { const [y, m, d] = s.split('-'); return `${Number(d)} ${BULAN[m - 1].slice(0, 3)} ${y}` }
const p = (v) => v < 0.001 ? '< 0,001' : fmt(v, 3)
const pTxt = (v) => v < 0.001 ? 'p < 0,001' : `p = ${fmt(v, 3)}`

let S // data situs
let model // model browser, dimuat saat halaman Coba dibuka

function best(task) {
  const e = S.eksperimen[task]
  const name = e.urutan[0]
  return { name, ...e.metode[name] }
}

// ---------------------------------------------------------------- Beranda
function beranda() {
  const r = S.ringkasan
  const b = best('sentimen'), a = best('aspek')
  const k = S.saham.korelasi_harian
  const verified = Object.keys(r.sumber_label).some((x) => x.includes('diperiksa manusia'))
  const w = S.mingguan.filter((x) => x.close)
  const awal = w[0].close, akhir = w[w.length - 1].close, ubah = (akhir / awal - 1) * 100
  const total = SENT.reduce((x, s) => x + r.sentimen[s], 0)
  const urut = ['positif', 'netral', 'negatif']
  const angka = (v, d) => `<b data-to="${v}" data-dec="${d}">${fmt(v, d)}</b>`
  return `
  <section class="hero">
    <div>
      <span class="badge"><span class="dot"></span>UAS Natural Language Processing · S-2 Teknik Informatika UNPAM</span>
      <h1>Membaca <span class="grad">sentimen berita</span> PT Amman Mineral dengan NLP</h1>
      <p class="lead">${fmt(r.judul)} judul berita tentang AMMAN dari ${fmt(r.media)} media (${tgl(r.dari)} sampai ${tgl(r.sampai)}) diklasifikasi menurut sentimen dan aspek, lalu dibandingkan dengan pergerakan saham AMMN di Bursa Efek Indonesia.</p>
      <div class="cta"><a class="btn" href="#coba">Coba klasifikasi judul →</a><a class="btn btn--line" href="#model">Lihat hasil model</a></div>
    </div>
    <div class="card hero-viz">
      <div class="hv-head"><span>AMMN.JK · harga penutupan mingguan dan sentimen berita</span><b>Rp${fmt(akhir)}</b>
        <em class="${ubah >= 0 ? 'up' : 'down'}">${ubah >= 0 ? '▲' : '▼'} ${fmt(Math.abs(ubah), 1)}% sejak IPO</em></div>
      <div id="g-hero"></div>
      <div class="split" role="img" aria-label="Komposisi sentimen: ${urut.map((s) => `${s} ${pct(r.sentimen[s] / total)}`).join(', ')}">
        ${urut.map((s) => `<i style="--w:${(r.sentimen[s] / total * 100).toFixed(1)}%;--c:${SENT_WARNA[s]}"></i>`).join('')}</div>
      <ul class="legend">${urut.map((s) => `<li><i style="background:${SENT_WARNA[s]}"></i>${s} <b>${fmt(r.sentimen[s])}</b> (${pct(r.sentimen[s] / total)})</li>`).join('')}</ul>
    </div>
  </section>
  <div class="stats">
    <div class="stat">${angka(r.judul, 0)}<span>judul berita berlabel dari ${fmt(r.media)} media</span></div>
    <div class="stat">${angka(b.macro_f1, 3)}<span>macro-F1 sentimen terbaik (${esc(b.name)})</span></div>
    <div class="stat">${angka(a.macro_f1, 3)}<span>macro-F1 aspek terbaik (${esc(a.name)})</span></div>
    <div class="stat">${angka(k.label_non_pasar['return_besok (t+1)'].rho, 2)}<span>korelasi sentimen berita non-pasar dengan return besok</span></div>
  </div>
  <div class="grid2">
    <section class="card">
      <h2>Latar belakang</h2>
      <p>AMMAN adalah produsen tembaga dan emas terbesar kedua di Indonesia, pemilik tambang Batu Hijau dan smelter di Sumbawa Barat. Sejak tercatat di bursa pada Juli 2023, perusahaan ini hampir setiap hari diberitakan: laba dan rugi, izin ekspor konsentrat, smelter yang berhenti karena keadaan kahar, keluar dari indeks MSCI, sampai kasus hukum komisaris.</p>
      <p>Investor, pemerintah daerah, dan perusahaan sendiri perlu tahu <b>nada pemberitaan</b> dan <b>topik apa yang sedang dibicarakan</b>. Membaca ribuan judul secara manual tidak praktis, sehingga diperlukan klasifikasi teks otomatis.</p>
    </section>
    <section class="card">
      <h2>Rumusan masalah</h2>
      <ol class="questions">
        <li>Metode NLP mana yang paling tepat mengklasifikasi sentimen judul berita AMMAN: lexicon, pembelajaran mesin klasik, model siap pakai, atau transformer yang dilatih ulang?</li>
        <li>Seberapa tepat aspek berita (keuangan, produksi, smelter, regulasi, lingkungan, K3) dapat dikenali otomatis, dan bagaimana sentimen tiap aspek?</li>
        <li>Apakah sentimen berita berhubungan dengan, atau dapat meramal, return saham AMMN?</li>
      </ol>
    </section>
  </div>
  <section class="card">
    <h2>Temuan utama</h2>
    <ul class="findings">
      <li><div><b>${esc(b.name)}</b> memberi hasil sentimen terbaik dengan macro-F1 ${fmt(b.macro_f1, 3)} (rentang 95%: ${fmt(b.ci95_macro_f1[0], 3)}–${fmt(b.ci95_macro_f1[1], 3)}). Lexicon umum InSet hanya ${fmt(S.eksperimen.sentimen.metode['Lexicon InSet'].macro_f1, 3)}, karena kata seperti "naik", "turun", dan "lepas" bermakna lain di berita saham. <a href="#model">Lihat hasil model</a></div></li>
      <li><div>Aspek berita dikenali dengan macro-F1 ${fmt(a.macro_f1, 3)} (${esc(a.name)})${(() => { const t = S.eksperimen.aspek.mcnemar_terbaik_vs_kedua; return t.p >= 0.05 ? `, tidak berbeda nyata dari ${esc(t.b)} (${pTxt(t.p)}), jadi untuk aspek model ringan sudah cukup` : '' })()}. Separuh pemberitaan adalah <b>Keuangan &amp; Saham</b>, dan aspek ini juga menyumbang berita negatif terbanyak. <a href="#data">Lihat data</a></div></li>
      <li><div>Sentimen semua berita berkorelasi lemah dengan return <b>hari yang sama</b> (ρ = ${fmt(k.label_semua['return_hari_ini (t)'].rho, 3)}, ${pTxt(k.label_semua['return_hari_ini (t)'].p)}), tetapi korelasi itu hilang pada berita non-pasar (ρ = ${fmt(k.label_non_pasar['return_hari_ini (t)'].rho, 3)}). Artinya, gerak harga yang menghasilkan berita, bukan sebaliknya. Sentimen tidak meramal return hari berikutnya, dan hasilnya sama setelah gerak IHSG dikeluarkan. <a href="#saham">Lihat analisis saham</a></div></li>
    </ul>
    ${verified ? '' : '<p class="note"><b>Status label:</b> label data uji masih label usulan mesin dan sedang diperiksa manusia. Angka di website ini akan diperbarui setelah pemeriksaan selesai.</p>'}
  </section>`
}

/** Grafik hero: garis harga mingguan yang tergambar perlahan, titik = minggu dengan sentimen jelas (|skor| ≥ 0,5, minimal 3 judul). */
function berandaInit() {
  const host = document.getElementById('g-hero')
  const rows = S.mingguan.filter((r) => r.close)
  const W = Math.max(300, host.clientWidth), H = Math.round(W * 0.42), P = { l: 4, r: 4, t: 12, b: 22 }
  const lo = Math.min(...rows.map((r) => r.close)), hi = Math.max(...rows.map((r) => r.close))
  const x = (i) => P.l + i * (W - P.l - P.r) / (rows.length - 1)
  const y = (v) => P.t + (hi - v) / (hi - lo) * (H - P.t - P.b)
  const line = rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.close).toFixed(1)}`).join('')
  const area = `${line}L${x(rows.length - 1)},${H - P.b}L${x(0)},${H - P.b}Z`
  const titik = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.n >= 3 && Math.abs(r.skor_semua) >= 0.5)
  const tahun = rows.map((r, i) => [r.minggu.slice(0, 4), i]).filter((t, k, a) => k === 0 || t[0] !== a[k - 1][0])
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Harga saham AMMN per minggu, ${tgl(rows[0].minggu)} sampai ${tgl(rows[rows.length - 1].minggu)}">
    <defs>
      <linearGradient id="hl" x1="0" x2="1"><stop offset="0" style="stop-color:var(--copper)"/><stop offset="1" style="stop-color:var(--gold)"/></linearGradient>
      <linearGradient id="ha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--copper);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--copper);stop-opacity:0"/></linearGradient>
    </defs>
    ${tahun.map(([t, i]) => `<text class="hero-tick" x="${x(i)}" y="${H - 4}">${t}</text>`).join('')}
    <path class="hero-area" d="${area}" fill="url(#ha)"/>
    <path class="hero-line" d="${line}" pathLength="1"/>
    ${titik.map(({ r, i }) => `<circle class="hero-dot" cx="${x(i).toFixed(1)}" cy="${y(r.close).toFixed(1)}" r="4.5" fill="${SENT_WARNA[r.skor_semua > 0 ? 'positif' : 'negatif']}" style="--d:${(i / rows.length).toFixed(3)}"/>`).join('')}
    <line class="hero-x" y1="${P.t}" y2="${H - P.b}" visibility="hidden"/>
  </svg>`
  const svg = host.querySelector('svg'), garis = host.querySelector('.hero-x')
  const tip = document.createElement('div')
  tip.className = 'tip'
  tip.hidden = true
  host.appendChild(tip)
  svg.addEventListener('pointermove', (e) => {
    const b = svg.getBoundingClientRect()
    const i = Math.max(0, Math.min(rows.length - 1, Math.round(((e.clientX - b.left) / b.width * W - P.l) / (W - P.l - P.r) * (rows.length - 1))))
    const r = rows[i], px = x(i) / W * b.width
    garis.setAttribute('x1', x(i)); garis.setAttribute('x2', x(i)); garis.setAttribute('visibility', 'visible')
    const s = r.skor_semua > 0.2 ? 'positif' : r.skor_semua < -0.2 ? 'negatif' : 'netral'
    tip.innerHTML = `<b>Minggu ${tgl(r.minggu)}</b><span>Harga Rp${fmt(r.close)} (${r.return >= 0 ? '+' : ''}${fmt(r.return, 1)}%)</span>
      <span><i style="background:${SENT_WARNA[s]}"></i>Skor sentimen ${fmt(r.skor_semua, 2)} · ${fmt(r.n)} judul</span>`
    tip.hidden = false
    tip.style.left = `${Math.min(px + 12, b.width - tip.offsetWidth)}px`
    tip.style.top = `${y(r.close) / H * b.height - tip.offsetHeight - 10}px`
  })
  svg.addEventListener('pointerleave', () => { tip.hidden = true; garis.setAttribute('visibility', 'hidden') })
}

/** Angka statistik berhitung naik dari 0 saat halaman dibuka. */
function hitungNaik(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  root.querySelectorAll('[data-to]').forEach((n) => {
    const to = Number(n.dataset.to), dec = Number(n.dataset.dec), t0 = performance.now(), dur = 1200
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3
      n.textContent = fmt(to * e, dec)
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
}

// ---------------------------------------------------------------- Data
function data() {
  const r = S.ringkasan
  const media = Object.entries(r.media_teratas)
  return `
  <span class="eyebrow">Data</span>
  <h1>Apa yang diberitakan tentang AMMAN</h1>
  <p class="lead">Judul dikumpulkan dari Google News dengan empat kata kunci, per bulan, lalu dibersihkan: judul yang tidak membahas AMMAN, halaman data saham, lowongan kerja, dan hasil turnamen tenis dibuang. Judul kembar dari beberapa media digabung menjadi satu peristiwa (${fmt(r.peristiwa)} peristiwa).</p>
  <section class="card">
    <h2>Jumlah judul per bulan</h2>
    <p class="muted">Pemberitaan melonjak sejak pertengahan 2026, bersamaan dengan keluarnya AMMN dari indeks MSCI, kasus hukum komisaris, dan dibukanya bandara. Sebagian kenaikan juga karena Google News lebih banyak menyimpan berita baru daripada berita lama, jadi volume antartahun tidak sepenuhnya sebanding.</p>
    <div id="g-bulanan"></div>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Sentimen per aspek</h2>
      <p class="muted">Sentimen dinilai dari sudut pandang perusahaan: kabar baik, kabar buruk, atau sekadar informasi.</p>
      <div id="g-aspek"></div>
    </section>
    <section class="card">
      <h2>Media terbanyak</h2>
      <table class="table"><thead><tr><th scope="col">Media</th><th scope="col" class="num">Judul</th></tr></thead>
      <tbody>${media.map(([m, n]) => `<tr><th scope="row">${esc(m)}</th><td class="num">${fmt(n)}</td></tr>`).join('')}</tbody></table>
    </section>
  </div>
  <section class="card">
    <h2>Pelabelan</h2>
    <p>Setiap judul diberi satu sentimen (positif, netral, negatif) dan satu aspek menurut <a href="penelitian/pedoman_label.md" target="_blank" rel="noopener">pedoman pelabelan</a> yang sama. Label awal dibuat dengan bantuan model bahasa besar, lalu <b>label data uji diperiksa manusia satu per satu</b>. Hanya data uji yang dipakai untuk menghitung skor model.</p>
    <table class="table"><thead><tr><th scope="col">Bagian</th><th scope="col" class="num">Judul</th></tr></thead><tbody>
      <tr><th scope="row">Data latih</th><td class="num">${fmt(S.eksperimen.data.latih)}</td></tr>
      <tr><th scope="row">Data uji (dipisah per peristiwa, supaya judul kembar tidak bocor)</th><td class="num">${fmt(S.eksperimen.data.uji)}</td></tr>
      ${Object.entries(r.sumber_label).map(([k, v]) => `<tr><th scope="row">Sumber label: ${esc(k)}</th><td class="num">${fmt(v)}</td></tr>`).join('')}
    </tbody></table>
  </section>`
}

function dataCharts() {
  const colors = SENT_WARNA
  const host = document.getElementById('g-bulanan')
  legend(host, SENT.map((s) => [s, colors[s]]))
  stackedColumns(host, S.bulanan, { x: 'bulan', keys: SENT, colors, label: (r) => { const [y, m] = r.bulan.split('-'); return `${BULAN[m - 1]} ${y}` } })
  table(host, ['Bulan', ...SENT, 'Total'], S.bulanan.map((r) => [r.bulan, ...SENT.map((s) => r[s]), SENT.reduce((a, s) => a + r[s], 0)]))
  const ha = document.getElementById('g-aspek')
  legend(ha, SENT.map((s) => [s, colors[s]]))
  const rows = [...S.aspek].sort((a, b) => SENT.reduce((x, s) => x + b[s], 0) - SENT.reduce((x, s) => x + a[s], 0))
  stacked100(ha, rows, { key: 'aspek', keys: SENT, colors })
  table(ha, ['Aspek', ...SENT], rows.map((r) => [r.aspek, ...SENT.map((s) => r[s])]))
}

// ---------------------------------------------------------------- Model
function modelPage() {
  const e = S.eksperimen
  const row = (task) => (name) => {
    const m = e[task].metode[name]
    const seeds = m.macro_f1_per_seed ? ` <small class="muted">(3 seed: ${m.macro_f1_per_seed.map((x) => fmt(x, 3)).join(', ')})</small>` : ''
    return `<tr class="${name === e[task].urutan[0] ? 'best' : ''}"><th scope="row">${esc(name)}${seeds}</th><td class="num">${fmt(m.akurasi, 3)}</td><td class="num">${fmt(m.macro_f1, 3)}</td>
      ${Object.values(m.f1_per_kelas).map((v) => `<td class="num">${fmt(v, 2)}</td>`).join('')}</tr>`
  }
  const mc = (task) => {
    const t = e[task].mcnemar_terbaik_vs_kedua
    return `Uji McNemar ${esc(t.a)} dibanding ${esc(t.b)}: ${t.hanya_a_benar} judul hanya benar oleh yang pertama, ${t.hanya_b_benar} hanya benar oleh yang kedua, ${pTxt(t.p)}${t.p < 0.05 ? ', jadi bedanya nyata' : ', jadi bedanya belum terbukti nyata'}.`
  }
  const b = best('sentimen')
  const asp = Object.keys(e.aspek.metode[e.aspek.urutan[0]].f1_per_kelas)
  return `
  <span class="eyebrow">Eksperimen 1 dan 2</span>
  <h1>Metode mana yang paling tepat?</h1>
  <p class="lead">Semua metode dilatih pada ${fmt(e.data.latih)} judul dan diuji pada ${fmt(e.data.uji)} judul yang sama. Ukuran utamanya macro-F1, rata-rata F1 ketiga kelas, supaya kelas negatif yang paling sedikit tetap dihitung setara.</p>
  <section class="card">
    <h2>Sentimen: macro-F1 dan rentang kepercayaan 95%</h2>
    <p class="muted">Garis mendatar adalah rentang hasil bootstrap 2.000 kali. Rentang yang bertumpuk berarti selisihnya belum tentu nyata.</p>
    <div id="g-sentimen"></div>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Macro-F1</th>${SENT.map((s) => `<th scope="col" class="num">F1 ${s}</th>`).join('')}</tr></thead>
    <tbody>${e.sentimen.urutan.map(row('sentimen')).join('')}</tbody></table></div>
    <p class="finding">${mc('sentimen')}</p>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Matriks kebingungan: ${esc(b.name)}</h2>
      <p class="muted">Baris = label sebenarnya. Kesalahan terbanyak ada di perbatasan netral dan positif, misalnya berita progres smelter atau rencana IPO.</p>
      <div id="g-cm"></div>
    </section>
    <section class="card">
      <h2>Mengapa lexicon umum gagal</h2>
      <p>Kamus sentimen umum memberi "turun" nilai negatif dan "naik" nilai positif, tetapi di berita AMMAN "Bos AMMN borong saham saat harga turun" adalah kabar baik, dan "lepas saham" oleh pemilik adalah kabar buruk walau tidak memuat kata negatif. Model siap pakai yang dilatih pada ulasan produk juga kesulitan dengan bahasa pasar modal.</p>
      <p>Model yang dilatih dengan judul berita AMMAN sendiri menangkap pola khusus domain ini: <i>ARB</i>, <i>didepak MSCI</i>, <i>top losers</i>, <i>buyback</i>, <i>borong</i>.</p>
    </section>
  </div>
  <section class="card">
    <h2>Aspek: tujuh kelas</h2>
    <div id="g-aspek-model"></div>
    <div class="table-wrap"><table class="table table--rapat"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Macro-F1</th>${asp.map((s) => `<th scope="col" class="num">${esc(s)}</th>`).join('')}</tr></thead>
    <tbody>${e.aspek.urutan.map(row('aspek')).join('')}</tbody></table></div>
    <p class="finding">${mc('aspek')} Aspek K3 &amp; Insiden hanya punya ${S.eksperimen.data.aspek_uji['K3 & Insiden'] ?? 0} judul uji, jadi skor kelas itu sangat tidak stabil.</p>
  </section>
  <section class="card">
    <h2>Judul yang salah ditebak (${esc(b.name)})</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Judul</th><th scope="col">Label</th><th scope="col">Tebakan</th></tr></thead>
    <tbody>${e.sentimen.contoh_salah.slice(0, 15).map((r) => `<tr><td>${esc(r.judul)}</td><td>${chip(r.sentimen)}</td><td>${chip(r.prediksi)}</td></tr>`).join('')}</tbody></table></div>
  </section>`
}

function modelCharts() {
  const e = S.eksperimen
  const rows = (task) => e[task].urutan.map((name) => {
    const m = e[task].metode[name]
    return { name, v: m.macro_f1, lo: m.ci95_macro_f1[0], hi: m.ci95_macro_f1[1], extra: `<span>Akurasi ${fmt(m.akurasi, 3)}</span>` }
  })
  dotInterval(document.getElementById('g-sentimen'), rows('sentimen'), { highlight: e.sentimen.urutan[0] })
  dotInterval(document.getElementById('g-aspek-model'), rows('aspek'), { highlight: e.aspek.urutan[0] })
  const b = best('sentimen')
  heatmap(document.getElementById('g-cm'), b.confusion, SENT)
}

// ---------------------------------------------------------------- Saham
function saham() {
  const s = S.saham
  const lags = ['return_kemarin (t-1)', 'return_hari_ini (t)', 'return_besok (t+1)', 'return_3_hari_berikutnya (t+1..t+3)']
  const nama = { label_semua: 'Semua berita (label)', label_non_pasar: 'Berita non-pasar (label)', model_semua: 'Semua berita (tebakan model)', model_non_pasar: 'Berita non-pasar (tebakan model)' }
  const ev = s.studi_peristiwa_non_pasar
  const mp = s.model_pasar
  const grup = (judul, n = 5) => `<tr class="grup"><th colspan="${n}" scope="colgroup">${judul}</th></tr>`
  const korRows = (obj) => Object.entries(obj).map(([k, v]) => `<tr><th scope="row">${nama[k]}</th>${lags.map((l) => `<td class="num${v[l].p < 0.05 ? ' sig' : ''}">${fmt(v[l].rho, 3)}<br><small class="muted">p ${p(v[l].p)}</small></td>`).join('')}</tr>`).join('')
  const grRows = (obj) => Object.entries(obj).filter(([k]) => k !== 'minggu').map(([k, v]) => `<tr><th scope="row">${esc(k.replace('->', '→').replaceAll('_', ' '))}</th><td class="num${v.lag_1 < 0.05 ? ' sig' : ''}">${p(v.lag_1)}</td><td class="num${v.lag_2 < 0.05 ? ' sig' : ''}">${p(v.lag_2)}</td></tr>`).join('')
  const evRows = (k) => ['positif', 'negatif'].map((a) => `<tr><th scope="row">${chip(a)}</th><td class="num">${ev[a].hari}</td>${k.map((c) => `<td class="num">${fmt(ev[a][c], 2)}</td>`).join('')}</tr>`).join('') +
    `<tr><th scope="row">Uji beda (p)</th><td></td>${k.map((c) => `<td class="num">${p(ev['uji_beda (Welch)'][c].p)}</td>`).join('')}</tr>`
  const kahar = s.peristiwa_negatif_terbesar.find((x) => x.judul.includes('Kahar'))
  return `
  <span class="eyebrow">Eksperimen 3</span>
  <h1>Apakah sentimen berita menggerakkan saham AMMN?</h1>
  <p class="lead">Indeks sentimen harian = (judul positif − judul negatif) ÷ semua judul pada hari bursa itu. Berita yang terbit setelah bursa tutup (16.00 WIB) dihitung ke hari bursa berikutnya. Periode ${tgl(s.periode[0])} sampai ${tgl(s.periode[1])}, ${fmt(s.hari_bursa)} hari bursa.</p>
  <section class="card">
    <div class="controls"><h2 style="margin:0 auto 0 0">Harga dan sentimen per minggu</h2>
      <div class="seg" role="group" aria-label="Berita yang dihitung"><button type="button" data-skor="skor_semua" aria-pressed="true">Semua berita</button><button type="button" data-skor="skor_non_pasar" aria-pressed="false">Hanya non-pasar</button></div></div>
    <p class="muted">Dua panel terpisah dengan sumbu waktu yang sama. "Non-pasar" berarti semua aspek selain Keuangan &amp; Saham, yaitu berita tentang produksi, smelter, regulasi, lingkungan, K3, dan manajemen.</p>
    <ul class="legend"><li><i style="background:var(--pos)"></i>minggu dominan positif</li><li><i style="background:var(--neg)"></i>minggu dominan negatif</li></ul>
    <div id="g-saham"></div>
  </section>
  <section class="card">
    <h2>Korelasi Spearman indeks sentimen dengan return</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Indeks sentimen hari t</th>${['Return t−1', 'Return t', 'Return t+1', 'Return t+1 s.d. t+3'].map((h) => `<th scope="col" class="num">${h}</th>`).join('')}</tr></thead>
    <tbody>${grup('Return biasa')}${korRows(s.korelasi_harian)}${grup('Return abnormal (gerak IHSG dikeluarkan)')}${korRows(s.korelasi_harian_abnormal)}</tbody></table></div>
    <p class="muted">Angka hijau tebal: p &lt; 0,05. Jumlah hari dengan berita: ${fmt(s.korelasi_harian.label_semua['return_hari_ini (t)'].n)} (semua) dan ${fmt(s.korelasi_harian.label_non_pasar['return_hari_ini (t)'].n)} (non-pasar).</p>
    <p class="finding"><b>Hubungan hanya muncul di hari yang sama, dan hanya bila judul pasar ikut dihitung.</b> Judul seperti "Saham AMMN melonjak 7,97%" ditulis karena harganya sudah bergerak, jadi korelasinya adalah gerak harga yang tercermin di berita. Setelah judul pasar dikeluarkan, sentimen berita tentang smelter, izin ekspor, atau kasus hukum tidak berhubungan dengan return di hari itu maupun hari-hari sesudahnya. Pola ini tetap sama setelah gerak IHSG dikeluarkan.</p>
  </section>
  <section class="card">
    <h2>Koreksi IHSG: return abnormal</h2>
    <p>Saat seluruh bursa turun, AMMN ikut turun walaupun beritanya baik. Karena itu setiap uji diulang dengan <b>return abnormal</b>, yaitu bagian return AMMN yang tidak dijelaskan oleh gerak IHSG. Model pasar dari ${fmt(mp.hari)} hari bursa: return AMMN = ${fmt(mp.alfa, 3)} + ${fmt(mp.beta, 2)} × return IHSG (R² = ${fmt(mp.r2, 2)}).</p>
    <p class="muted">Beta ${fmt(mp.beta, 2)} berarti AMMN rata-rata bergerak ${fmt(mp.beta, 1)} kali gerak IHSG, dan IHSG menjelaskan sekitar ${fmt(mp.r2 * 100, 0)}% variasi return harian AMMN. Return abnormal hari t = return AMMN − (${fmt(mp.alfa, 3)} + ${fmt(mp.beta, 2)} × return IHSG).</p>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Uji Granger mingguan</h2>
      <p class="muted">Apakah nilai minggu-minggu sebelumnya membantu meramal yang lain? Nilai p (${s.granger_mingguan.minggu} minggu).</p>
      <table class="table"><thead><tr><th scope="col">Arah</th><th scope="col" class="num">Lag 1</th><th scope="col" class="num">Lag 2</th></tr></thead><tbody>
      ${grup('Return biasa', 3)}${grRows(s.granger_mingguan)}${grup('Return abnormal', 3)}${grRows(s.granger_mingguan_abnormal)}
      </tbody></table>
      <p>Tidak ada arah yang signifikan, baik dengan return biasa maupun return abnormal: sentimen minggu lalu tidak meramal return minggu ini, dan sebaliknya.</p>
    </section>
    <section class="card">
      <h2>Studi peristiwa berita non-pasar</h2>
      <p class="muted">Hari bursa dengan berita non-pasar yang jelas positif (skor ≥ 0,5) atau jelas negatif (≤ −0,5). Return dalam persen.</p>
      <table class="table"><thead><tr><th scope="col">Hari</th><th scope="col" class="num">Jumlah</th><th scope="col" class="num">Return t</th><th scope="col" class="num">Return t+1</th><th scope="col" class="num">t+1 s.d. t+3</th></tr></thead><tbody>
        ${grup('Return biasa')}${evRows(['r_t', 'r_t1', 'car_t1_t3'])}${grup('Return abnormal')}${evRows(['ar_t', 'ar_t1', 'car_ar_t1_t3'])}
      </tbody></table>
      <p>Rata-rata return setelah hari berita baik dan berita buruk tidak berbeda nyata, juga setelah dikoreksi IHSG. Satu pengecualian yang terlihat jelas adalah berhentinya smelter karena keadaan kahar (Oktober 2025): return ${fmt(kahar?.r_t ?? NaN, 1)}% di hari itu, atau ${fmt(kahar?.ar_t ?? NaN, 1)}% setelah gerak IHSG dikeluarkan.</p>
    </section>
  </div>
  <section class="card">
    <h2>Hari dengan berita non-pasar negatif terbanyak</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Hari bursa</th><th scope="col">Contoh judul</th><th scope="col" class="num">Judul</th><th scope="col" class="num">Return t</th><th scope="col" class="num">Abnormal t</th><th scope="col" class="num">Abnormal t+1 s.d. t+3</th></tr></thead>
    <tbody>${s.peristiwa_negatif_terbesar.map((r) => `<tr><td>${tgl(r.hari)}</td><td>${esc(r.judul)}</td><td class="num">${r.n}</td><td class="num">${fmt(r.r_t, 2)}</td><td class="num">${fmt(r.ar_t, 2)}</td><td class="num">${fmt(r.car_ar_t1_t3, 2)}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">Return abnormal = return AMMN dikurangi bagian yang dijelaskan IHSG. Keterbatasan: hanya judul (bukan isi berita), hanya satu saham, dan belum dikoreksi dengan harga tembaga atau emas dunia. Bukan rekomendasi investasi.</p>
  </section>`
}

function sahamCharts() {
  const host = document.getElementById('g-saham')
  const draw = (skor) => priceAndSentiment(host, S.mingguan, { skor })
  draw('skor_semua')
  table(host, ['Minggu', 'Harga', 'Return %', 'Skor semua', 'Skor non-pasar', 'Judul'], S.mingguan.map((r) => [r.minggu, fmt(r.close), fmt(r.return, 2), fmt(r.skor_semua, 2), fmt(r.skor_non_pasar, 2), fmt(r.n)]))
  document.querySelectorAll('[data-skor]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-skor]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    draw(b.dataset.skor)
  }))
}

// ---------------------------------------------------------------- Coba sendiri
const CONTOH = [
  'Laba Amman Mineral melonjak 200 persen berkat produksi emas yang tinggi',
  'Smelter Amman berhenti beroperasi akibat kebakaran, ekspor konsentrat tertahan',
  'Saham AMMN ambles hingga ARB setelah didepak dari indeks MSCI',
  'Amman Mineral gelar RUPS tahunan pada bulan Juni',
  'Warga lingkar tambang protes soal pembebasan lahan proyek Elang',
  'Direktur Amman borong 2 juta saham AMMN saat harga turun',
]

function coba() {
  return `
  <span class="eyebrow">Coba sendiri</span>
  <h1>Klasifikasi judul berita Anda</h1>
  <p class="lead">Model TF-IDF + Logistic Regression berjalan langsung di browser, tanpa server dan tanpa mengirim teks ke mana pun. IndoBERT sedikit lebih akurat tetapi berukuran sekitar 500 MB, terlalu besar untuk browser. Model ini dilatih ulang pada semua ${fmt(S.ringkasan.judul)} judul berlabel setelah evaluasi selesai.</p>
  <section class="card">
    <label for="teks"><b>Judul berita</b></label>
    <textarea id="teks" rows="3" placeholder="Tulis atau tempel judul berita tentang AMMAN"></textarea>
    <div class="controls" style="margin-top:10px"><button class="btn" id="klasifikasi" type="button" disabled>Memuat model…</button></div>
    <p class="examples-label">Atau pilih contoh</p>
    <div class="examples">${CONTOH.map((c) => `<button type="button">${esc(c)}</button>`).join('')}</div>
    <div id="hasil" aria-live="polite"></div>
  </section>
  <p class="muted">Model hanya mengenal pola dari judul berita AMMAN 2023–2026. Untuk perusahaan lain atau kalimat panjang, hasilnya bisa meleset.</p>`
}

async function cobaInit() {
  const btn = document.getElementById('klasifikasi'), ta = document.getElementById('teks'), out = document.getElementById('hasil')
  model ??= new Model(await fetch('aset/model.json').then((r) => r.json()))
  btn.disabled = false
  btn.textContent = 'Klasifikasi'
  const run = () => {
    const t = ta.value.trim()
    if (!t) return
    const s = model.predict(t, 'sentimen'), a = model.predict(t, 'aspek')
    const words = s.words.filter((w) => w.w > 0)
    out.innerHTML = `<div class="result">
      <div><span class="eyebrow">Sentimen</span><p class="verdict">${chip(s.label)}</p>${probBars(s.probs, (l) => SENT_WARNA[l])}
        ${words.length ? `<p class="muted">Kata yang paling mendorong ke "${s.label}":</p><ul class="words">${words.map((w) => `<li>${esc(w.term)}</li>`).join('')}</ul>` : ''}</div>
      <div><span class="eyebrow">Aspek</span><p class="verdict" style="font-size:1.2rem">${esc(a.label)}</p>${probBars(a.probs.slice(0, 4), () => 'var(--ink-2)')}</div></div>`
  }
  btn.addEventListener('click', run)
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run() } })
  document.querySelectorAll('.examples button').forEach((b) => b.addEventListener('click', () => { ta.value = b.textContent; run() }))
}

// ---------------------------------------------------------------- Jelajah berita
function berita() {
  const aspek = [...new Set(S.berita.map((b) => b.aspek))].sort()
  return `
  <span class="eyebrow">Jelajah berita</span>
  <h1>${fmt(S.berita.length)} judul berlabel</h1>
  <section class="card">
    <div class="controls">
      <label>Cari judul<input type="search" id="q" placeholder="misalnya smelter, MSCI, dividen"></label>
      <label>Sentimen<select id="fs"><option value="">Semua</option>${SENT.map((s) => `<option>${s}</option>`).join('')}</select></label>
      <label>Aspek<select id="fa"><option value="">Semua</option>${aspek.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>
    </div>
    <p class="muted" id="jumlah" role="status"></p>
    <div class="table-wrap"><table class="table news-table"><thead><tr><th scope="col">Tanggal</th><th scope="col">Judul</th><th scope="col">Sentimen</th><th scope="col">Aspek</th></tr></thead><tbody id="rows"></tbody></table></div>
    <div class="pager"><button class="btn btn--line" id="prev" type="button">Sebelumnya</button><span id="hal" class="muted"></span><button class="btn btn--line" id="next" type="button">Berikutnya</button></div>
  </section>`
}

function beritaInit() {
  const PER = 40
  let page = 0
  const list = [...S.berita].sort((a, b) => b.tanggal.localeCompare(a.tanggal))
  const render = () => {
    const q = document.getElementById('q').value.toLowerCase().trim()
    const fs = document.getElementById('fs').value, fa = document.getElementById('fa').value
    const rows = list.filter((b) => (!q || b.judul.toLowerCase().includes(q)) && (!fs || b.sentimen === fs) && (!fa || b.aspek === fa))
    const pages = Math.max(1, Math.ceil(rows.length / PER))
    page = Math.min(page, pages - 1)
    document.getElementById('jumlah').textContent = `${fmt(rows.length)} judul`
    document.getElementById('rows').innerHTML = rows.slice(page * PER, page * PER + PER).map((b) => `<tr><td><b>${tglPendek(b.tanggal)}</b>${esc(b.media)}</td>
      <td><a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.judul)}</a></td><td>${chip(b.sentimen)}</td><td><span class="chip chip--aspek">${esc(b.aspek)}</span></td></tr>`).join('')
    document.getElementById('hal').textContent = `Halaman ${page + 1} dari ${pages}`
    document.getElementById('prev').disabled = page === 0
    document.getElementById('next').disabled = page >= pages - 1
  }
  for (const id of ['q', 'fs', 'fa']) document.getElementById(id).addEventListener('input', () => { page = 0; render() })
  document.getElementById('prev').addEventListener('click', () => { page--; render() })
  document.getElementById('next').addEventListener('click', () => { page++; render() })
  render()
}

// ---------------------------------------------------------------- Metode
function metode() {
  return `
  <span class="eyebrow">Metode</span>
  <h1>Alur penelitian</h1>
  <section class="card">
    <ol class="steps">
      <li><b>Pengumpulan.</b> Google News RSS, kata kunci "Amman Mineral", "AMMN saham", "smelter Amman", dan "Amman Batu Hijau", dipecah per bulan dari Januari 2023 sampai Desember 2026 supaya tidak terpotong batas 100 hasil. Harga harian AMMN.JK dan IHSG (^JKSE) dari Yahoo Finance.</li>
      <li><b>Pembersihan.</b> Judul harus menyebut AMMAN, AMMN, AMNT, Batu Hijau, atau Blok Elang. Judul kembar dalam 7 hari dikelompokkan dengan kemiripan TF-IDF karakter (≥ 0,6).</li>
      <li><b>Pelabelan.</b> Satu sentimen dan satu aspek per judul menurut pedoman tertulis. Label awal dibantu model bahasa besar, data uji diperiksa manusia.</li>
      <li><b>Pembagian data.</b> 25% peristiwa menjadi data uji, dipisah per peristiwa supaya judul kembar tidak ada di dua sisi.</li>
      <li><b>Model.</b> Lexicon InSet (ambang disetel di data latih); TF-IDF kata 1–2 dan karakter 3–5 + Logistic Regression; embedding paraphrase-multilingual-MiniLM + Logistic Regression; model sentimen Indonesia siap pakai tanpa latih ulang; IndoBERT-base yang dilatih ulang (4 epoch untuk sentimen dan 5 untuk aspek, lr 3e-5, batch 16, panjang 64 token, 3 seed).</li>
      <li><b>Evaluasi.</b> Akurasi, macro-F1, F1 per kelas, rentang kepercayaan bootstrap 95%, dan uji McNemar untuk dua metode teratas.</li>
      <li><b>Analisis saham.</b> Indeks sentimen harian dan mingguan, korelasi Spearman dengan return t−1 sampai t+3, uji Granger mingguan dua arah, dan studi peristiwa berita non-pasar. Semua uji diulang dengan return abnormal dari model pasar terhadap IHSG.</li>
    </ol>
  </section>
  <section class="card">
    <h2>Rumus</h2>
    <p><b>Macro-F1</b> = rata-rata F1 tiap kelas, dengan F1 = 2 × presisi × recall ÷ (presisi + recall).</p>
    <p><b>TF-IDF</b>: bobot istilah = (1 + ln tf) × idf, dengan idf = ln((1 + n) ÷ (1 + df)) + 1, lalu vektor dinormalkan L2.</p>
    <p><b>Indeks sentimen</b> hari t = (jumlah positif − jumlah negatif) ÷ jumlah judul hari t, bernilai −1 sampai +1.</p>
    <p><b>Return</b> hari t = (harga penutupan t ÷ harga penutupan t−1 − 1) × 100%.</p>
    <p><b>Return abnormal</b> hari t = return AMMN − (α + β × return IHSG), dengan α dan β dari regresi OLS return harian AMMN atas return IHSG.</p>
  </section>
  <section class="card">
    <h2>Keterbatasan</h2>
    <ul>
      <li>Hanya judul berita, bukan isi artikel. Google News tidak memuat semua berita.</li>
      <li>Data uji ${fmt(S.eksperimen.data.uji)} judul: rentang kepercayaan masih lebar, dan aspek K3 &amp; Insiden sangat sedikit.</li>
      <li>Label data latih dibantu mesin dan hanya diperiksa sekilas, sehingga ada kemungkinan bias pelabelan.</li>
      <li>Analisis saham sudah dikoreksi dengan IHSG, tetapi belum dengan harga tembaga atau emas dunia.</li>
    </ul>
  </section>`
}

// ---------------------------------------------------------------- Router
const PAGES = {
  beranda: [beranda, berandaInit], data: [data, dataCharts], model: [modelPage, modelCharts], saham: [saham, sahamCharts],
  coba: [coba, cobaInit], berita: [berita, beritaInit], metode: [metode],
}

function route(animasi = true) {
  const id = location.hash.slice(1) || 'beranda'
  const [html, after] = PAGES[id] ?? PAGES.beranda
  main.classList.toggle('diam', !animasi)
  main.innerHTML = html()
  ;[...main.children].forEach((c, i) => c.style.setProperty('--i', i))
  after?.()
  if (animasi) hitungNaik(main)
  document.querySelectorAll('.top nav a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (PAGES[id] ? id : 'beranda')))
  document.querySelectorAll('.top nav a[aria-current]').forEach((a) => a.setAttribute('aria-current', 'page'))
  if (animasi) window.scrollTo({ top: 0, behavior: 'instant' })
  requestAnimationFrame(progres)
}

let resize, lebar = innerWidth
window.addEventListener('resize', () => {
  clearTimeout(resize)
  resize = setTimeout(() => {
    if (innerWidth === lebar) return // abaikan perubahan tinggi saja (misalnya bilah alamat di ponsel)
    lebar = innerWidth
    const id = location.hash.slice(1) || 'beranda'
    if (['beranda', 'data', 'model', 'saham'].includes(id)) route(false)
  }, 250)
})

const garisProgres = document.querySelector('.progress')
const progres = () => { const h = document.documentElement.scrollHeight - innerHeight; garisProgres.style.setProperty('--p', h > 0 ? scrollY / h : 0) }
window.addEventListener('scroll', progres, { passive: true })

fetch('aset/situs.json').then((r) => r.json()).then((d) => {
  S = d
  window.addEventListener('hashchange', route)
  route()
}).catch(() => { main.innerHTML = '<p class="note">Data gagal dimuat. Jalankan website lewat server lokal, misalnya <code>python -m http.server</code>.</p>' })
