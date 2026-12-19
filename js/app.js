// Website hasil penelitian. Semua angka dibaca dari aset/situs.json (dibuat oleh penelitian/ekspor_web.py).

import { SENT, SENT_WARNA, dotInterval, fmt, heatmap, legend, priceAndSentiment, probBars, stacked100, stackedColumns, table } from './grafik.js'
import { Model } from './model.js'
import { bukaPresentasi } from './presentasi.js'

const main = document.getElementById('isi')
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const chip = (s) => `<span class="chip chip--${s}">${s}</span>`
const pct = (x, d = 0) => fmt(x * 100, d) + '%'
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const tgl = (s) => { const [y, m, d] = s.split('-'); return `${Number(d)} ${BULAN[m - 1]} ${y}` }
const tglPendek = (s) => { const [y, m, d] = s.split('-'); return `${Number(d)} ${BULAN[m - 1].slice(0, 3)} ${y}` }
const bulanTahun = (s) => { const [y, m] = s.split('-'); return `${BULAN[m - 1]} ${y}` }
const p = (v) => v < 0.001 ? '< 0,001' : fmt(v, 3)
const pTxt = (v) => v < 0.001 ? 'p < 0,001' : `p = ${fmt(v, 3)}`

let S // data situs
let model // model browser, dimuat saat halaman Coba dibuka

function best(task) {
  const e = S.eksperimen[task]
  const name = e.urutan[0]
  return { name, ...e.metode[name] }
}

/** Label data uji sudah diperiksa manusia atau belum. Dipakai supaya teks situs tidak mendahului kenyataan. */
const sudahDiperiksa = () => Object.keys(S.ringkasan.sumber_label).some((x) => x.includes('diperiksa manusia'))

// ---------------------------------------------------------------- Beranda
function beranda() {
  const r = S.ringkasan
  const b = best('sentimen'), a = best('aspek')
  const k = S.saham.korelasi_harian
  const w = S.mingguan.filter((x) => x.close)
  const awal = w[0].close, akhir = w[w.length - 1].close, ubah = (akhir / awal - 1) * 100
  const total = SENT.reduce((x, s) => x + r.sentimen[s], 0)
  const urut = ['positif', 'netral', 'negatif']
  const angka = (v, d) => `<b data-to="${v}" data-dec="${d}">${fmt(v, d)}</b>`
  return `
  <section class="hero">
    <div>
      <span class="badge"><span class="dot"></span>UAS Natural Language Processing · S-2 Teknik Informatika UNPAM</span>
      <h1>Analisis sentimen berita <span class="grad">AMMAN</span></h1>
      <p class="lead">Klasifikasi sentimen dan aspek untuk ${fmt(r.judul)} judul berita PT Amman Mineral Internasional Tbk (AMMN) dari ${fmt(r.media)} media, terbit ${tgl(r.dari)} sampai ${tgl(r.sampai)}. ${S.eksperimen.sentimen.urutan.length} metode NLP dibandingkan secara empiris pada data uji hold-out, lalu indeks sentimen yang dihasilkan diuji secara statistik terhadap return harian saham AMMN di Bursa Efek Indonesia.</p>
      <p class="muted">Disusun oleh <b>MUHAMMAD AL FARISY</b> (NIM 251012000019)</p>
      <div class="cta"><a class="btn" href="#coba">Uji model →</a><a class="btn btn--line" href="#model">Hasil model</a><a class="btn btn--line" href="#presentasi">Presentasi</a></div>
    </div>
    <div class="card hero-viz">
      <div class="hv-head"><span>AMMN.JK · harga penutupan tiap minggu</span><b>Rp${fmt(akhir)}</b>
        <em class="${ubah >= 0 ? 'up' : 'down'}">${ubah >= 0 ? '▲' : '▼'} ${fmt(Math.abs(ubah), 1)}% sejak IPO</em></div>
      <div id="g-hero"></div>
      <div class="split" role="img" aria-label="Komposisi sentimen: ${urut.map((s) => `${s} ${pct(r.sentimen[s] / total)}`).join(', ')}">
        ${urut.map((s) => `<i style="--w:${(r.sentimen[s] / total * 100).toFixed(1)}%;--c:${SENT_WARNA[s]}"></i>`).join('')}</div>
      <ul class="legend">${urut.map((s) => `<li><i style="background:${SENT_WARNA[s]}"></i>${s} <b>${fmt(r.sentimen[s])}</b> (${pct(r.sentimen[s] / total)})</li>`).join('')}</ul>
    </div>
  </section>
  <div class="stats">
    <div class="stat">${angka(r.judul, 0)}<span>judul berlabel, dari ${fmt(r.media)} media</span></div>
    <div class="stat">${angka(b.macro_f1, 3)}<span>macro-F1 sentimen, ${esc(b.name)}</span></div>
    <div class="stat">${angka(a.macro_f1, 3)}<span>macro-F1 aspek, ${esc(a.name)}</span></div>
    <div class="stat">${angka(k.label_non_pasar['return_besok (t+1)'].rho, 2)}<span>ρ Spearman sentimen non-pasar vs return t+1</span></div>
  </div>
  <div class="grid2">
    <section class="card">
      <h2>Latar belakang</h2>
      <p>PT Amman Mineral Internasional Tbk mengoperasikan tambang tembaga dan emas Batu Hijau serta smelter tembaga, keduanya di Kabupaten Sumbawa Barat. Sejak tercatat di BEI pada Juli 2023, perusahaan ini rutin diberitakan media ekonomi: laporan laba kuartalan, izin ekspor konsentrat, penghentian smelter karena keadaan kahar, pengeluaran dari indeks MSCI, dan perkara hukum komisaris.</p>
      <p>Volume pemberitaan tersebut tidak praktis dianalisis secara manual. Penelitian ini membangun model klasifikasi teks untuk menentukan polaritas sentimen dan aspek setiap judul, lalu memakai keluarannya sebagai variabel dalam analisis hubungan pemberitaan dengan return saham AMMN.</p>
    </section>
    <section class="card">
      <h2>Rumusan masalah</h2>
      <ol class="questions">
        <li>Bagaimana perbandingan kinerja (macro-F1) metode klasifikasi sentimen judul berita AMMAN: lexicon-based, machine learning klasik, model pra-latih tanpa fine-tuning, dan transformer yang di-fine-tune?</li>
        <li>Seberapa akurat model mengklasifikasikan aspek berita (keuangan, produksi, smelter, regulasi, lingkungan, K3), dan bagaimana distribusi sentimen pada tiap aspek?</li>
        <li>Apakah indeks sentimen berita berkorelasi dengan return saham AMMN, dan apakah indeks tersebut memiliki daya prediksi terhadap return hari berikutnya?</li>
      </ol>
    </section>
  </div>
  <section class="card">
    <h2>Ringkasan hasil</h2>
    <ul class="findings">
      <li><div><b>Sentimen.</b> Macro-F1 tertinggi diperoleh ${esc(b.name)}, ${fmt(b.macro_f1, 3)} (CI 95% ${fmt(b.ci95_macro_f1[0], 3)}–${fmt(b.ci95_macro_f1[1], 3)}). Lexicon InSet hanya mencapai ${fmt(S.eksperimen.sentimen.metode['Lexicon InSet'].macro_f1, 3)} akibat pergeseran domain (domain shift): kata seperti "naik", "turun", dan "lepas" memiliki polaritas berbeda dalam berita pasar modal. <a href="#model">Detail hasil model</a></div></li>
      <li><div><b>Aspek.</b> Macro-F1 tertinggi ${fmt(a.macro_f1, 3)} oleh ${esc(a.name)}${(() => { const t = S.eksperimen.aspek.mcnemar_terbaik_vs_kedua; return t.p >= 0.05 ? `, tidak berbeda signifikan dengan ${esc(t.b)} (${pTxt(t.p)}). Karena itu model TF-IDF yang lebih ringan dipakai untuk inferensi di situs ini` : '' })()}. Distribusi aspek tidak seimbang: sekitar separuh judul termasuk <b>Keuangan &amp; Saham</b>, yang juga memiliki frekuensi sentimen negatif tertinggi. <a href="#data">Distribusi data</a></div></li>
      <li><div><b>Saham.</b> Indeks sentimen berkorelasi positif dan signifikan dengan return <b>hari yang sama</b> (ρ = ${fmt(k.label_semua['return_hari_ini (t)'].rho, 3)}, ${pTxt(k.label_semua['return_hari_ini (t)'].p)}). Setelah judul berita pasar dikeluarkan, korelasinya turun menjadi ρ = ${fmt(k.label_non_pasar['return_hari_ini (t)'].rho, 3)} (tidak signifikan), sehingga korelasi tersebut berasal dari judul yang melaporkan pergerakan harga (kausalitas terbalik). Indeks sentimen tidak berkorelasi signifikan dengan return t+1, baik pada return mentah maupun return abnormal terhadap IHSG, sehingga tidak ditemukan daya prediksi. <a href="#saham">Uji statistik saham</a></div></li>
    </ul>
    ${sudahDiperiksa() ? '' : '<p class="note"><b>Status label:</b> label data uji masih berupa anotasi awal large language model (LLM) dan belum divalidasi manual. Seluruh metrik akan dihitung ulang setelah validasi selesai.</p>'}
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
      <linearGradient id="ha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--copper);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--copper);stop-opacity:0"/></linearGradient>
    </defs>
    ${tahun.map(([t, i]) => `<text class="hero-tick" x="${x(i)}" y="${H - 4}">${t}</text>`).join('')}
    <path class="hero-area" d="${area}" fill="url(#ha)"/>
    <path class="hero-line" d="${line}" pathLength="1"/>
    ${titik.map(({ r, i }) => `<circle class="hero-dot" cx="${x(i).toFixed(1)}" cy="${y(r.close).toFixed(1)}" r="4" fill="${SENT_WARNA[r.skor_semua > 0 ? 'positif' : 'negatif']}" style="--d:${(i / rows.length).toFixed(3)}"/>`).join('')}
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
  <h1>Data berita</h1>
  <p class="lead">Data dikumpulkan dari RSS Google News dengan empat kata kunci dan kueri per bulan. Data yang tidak relevan (halaman data saham, lowongan kerja, hasil turnamen tenis) dihapus melalui penyaringan berbasis aturan. Judul near-duplicate dari beberapa media dikelompokkan menjadi satu peristiwa, sehingga diperoleh ${fmt(r.peristiwa)} peristiwa unik.</p>
  <section class="card">
    <h2>Jumlah judul per bulan</h2>
    <p class="muted">Volume judul meningkat sejak pertengahan 2026, bersamaan dengan pengeluaran AMMN dari indeks MSCI, perkara hukum komisaris, dan peresmian bandara. Perbandingan antartahun mengandung bias seleksi karena cakupan arsip Google News untuk berita lama lebih rendah daripada berita baru.</p>
    <div id="g-bulanan"></div>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Sentimen tiap aspek</h2>
      <p class="muted">Polaritas dinilai dari sudut pandang perusahaan: positif (berdampak baik), negatif (berdampak buruk), dan netral (informatif).</p>
      <div id="g-aspek"></div>
    </section>
    <section class="card">
      <h2>Sepuluh media dengan judul terbanyak</h2>
      <table class="table"><thead><tr><th scope="col">Media</th><th scope="col" class="num">Judul</th></tr></thead>
      <tbody>${media.map(([m, n]) => `<tr><th scope="row">${esc(m)}</th><td class="num">${fmt(n)}</td></tr>`).join('')}</tbody></table>
    </section>
  </div>
  <section class="card">
    <h2>Anotasi data</h2>
    <p>Setiap judul diberi satu label sentimen dan satu label aspek berdasarkan <a href="penelitian/pedoman_label.md" target="_blank" rel="noopener">pedoman pelabelan</a>. Anotasi awal dibuat dengan bantuan large language model (LLM). Label data uji ${sudahDiperiksa() ? 'sudah divalidasi manual satu per satu' : 'belum divalidasi manual; seluruh metrik dihitung ulang setelah validasi selesai'}. Seluruh metrik evaluasi dihitung pada data uji hold-out.</p>
    <table class="table"><thead><tr><th scope="col">Bagian</th><th scope="col" class="num">Judul</th></tr></thead><tbody>
      <tr><th scope="row">Data latih</th><td class="num">${fmt(S.eksperimen.data.latih)}</td></tr>
      <tr><th scope="row">Data uji (group split per peristiwa untuk mencegah data leakage)</th><td class="num">${fmt(S.eksperimen.data.uji)}</td></tr>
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
    return `Uji McNemar dua metode teratas, ${esc(t.a)} dan ${esc(t.b)}: ${t.hanya_a_benar} judul hanya benar pada metode pertama, ${t.hanya_b_benar} judul hanya benar pada metode kedua, ${pTxt(t.p)}.${t.p < 0.05 ? ' Selisihnya signifikan.' : ' Selisihnya tidak signifikan.'}`
  }
  const b = best('sentimen')
  const asp = Object.keys(e.aspek.metode[e.aspek.urutan[0]].f1_per_kelas)
  return `
  <span class="eyebrow">Eksperimen 1 dan 2</span>
  <h1>Perbandingan metode</h1>
  <p class="lead">${e.sentimen.urutan.length} metode sentimen dilatih dan dievaluasi pada pembagian data yang sama: ${fmt(e.data.latih)} judul latih dan ${fmt(e.data.uji)} judul uji. Metrik utama adalah macro-F1, yaitu rata-rata F1 per kelas, karena distribusi kelas tidak seimbang dan kelas minoritas (negatif) perlu berbobot sama.</p>
  <section class="card">
    <h2>Sentimen: macro-F1 dan interval kepercayaan 95%</h2>
    <p class="muted">Garis horizontal adalah interval kepercayaan 95% hasil bootstrap (2.000 resampling). Interval yang beririsan belum menunjukkan perbedaan signifikan; signifikansi diuji dengan uji McNemar.</p>
    <div id="g-sentimen"></div>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Macro-F1</th>${SENT.map((s) => `<th scope="col" class="num">F1 ${s}</th>`).join('')}</tr></thead>
    <tbody>${e.sentimen.urutan.map(row('sentimen')).join('')}</tbody></table></div>
    <p class="finding">${mc('sentimen')}</p>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Confusion matrix: ${esc(b.name)}</h2>
      <p class="muted">Baris adalah label aktual, kolom adalah label prediksi. Misklasifikasi terbanyak terjadi antara kelas netral dan positif, sebagian pada judul tentang progres smelter dan rencana IPO.</p>
      <div id="g-cm"></div>
    </section>
    <section class="card">
      <h2>Pergeseran domain pada lexicon umum</h2>
      <p>Lexicon umum memberi bobot negatif pada kata "turun" dan positif pada "naik". Judul "Bos AMMN borong saham saat harga turun" berpolaritas positif bagi perusahaan, sedangkan "lepas saham" oleh pemegang saham utama berpolaritas negatif meskipun tidak memuat kata negatif. Model pra-latih tanpa fine-tuning mengalami domain shift yang sama karena dilatih pada korpus ulasan produk.</p>
      <p>Model yang di-fine-tune dengan judul AMMAN mempelajari kosakata spesifik domain pasar modal, seperti <i>ARB</i>, <i>didepak MSCI</i>, <i>top losers</i>, <i>buyback</i>, dan <i>borong</i>.</p>
    </section>
  </div>
  <section class="card">
    <h2>Aspek: tujuh kelas</h2>
    <p class="muted">Klasifikasi aspek lebih mudah karena fitur leksikalnya eksplisit. Judul tentang smelter hampir selalu memuat token "smelter", dan judul tentang royalti memuat token "royalti".</p>
    <div id="g-aspek-model"></div>
    <div class="table-wrap"><table class="table table--rapat"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Macro-F1</th>${asp.map((s) => `<th scope="col" class="num">${esc(s)}</th>`).join('')}</tr></thead>
    <tbody>${e.aspek.urutan.map(row('aspek')).join('')}</tbody></table></div>
    <p class="finding">${mc('aspek')} Kelas K3 &amp; Insiden hanya memiliki ${S.eksperimen.data.aspek_uji['K3 & Insiden'] ?? 0} judul uji, sehingga estimasi F1 kelas tersebut memiliki varians tinggi.</p>
  </section>
  <section class="card">
    <h2>Analisis galat (${esc(b.name)})</h2>
    <p class="muted">Lima belas contoh misklasifikasi. Sebagian merupakan judul yang ambigu secara anotasi, misalnya berita IPO yang oversubscribed, yang dapat diberi label netral maupun positif.</p>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Judul</th><th scope="col">Label</th><th scope="col">Prediksi</th></tr></thead>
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
  const nama = { label_semua: 'Semua berita (label)', label_non_pasar: 'Berita non-pasar (label)', model_semua: 'Semua berita (prediksi model)', model_non_pasar: 'Berita non-pasar (prediksi model)' }
  const ev = s.studi_peristiwa_non_pasar
  const mp = s.model_pasar
  const grup = (judul, n = 5) => `<tr class="grup"><th colspan="${n}" scope="colgroup">${judul}</th></tr>`
  const korRows = (obj) => Object.entries(obj).map(([k, v]) => `<tr><th scope="row">${nama[k]}</th>${lags.map((l) => `<td class="num${v[l].p < 0.05 ? ' sig' : ''}">${fmt(v[l].rho, 3)}<br><small class="muted">p ${p(v[l].p)}</small></td>`).join('')}</tr>`).join('')
  const grRows = (obj) => Object.entries(obj).filter(([k]) => k !== 'minggu').map(([k, v]) => `<tr><th scope="row">${esc(k.replace('->', '→').replaceAll('_', ' '))}</th><td class="num${v.lag_1 < 0.05 ? ' sig' : ''}">${p(v.lag_1)}</td><td class="num${v.lag_2 < 0.05 ? ' sig' : ''}">${p(v.lag_2)}</td></tr>`).join('')
  const evRows = (k) => ['positif', 'negatif'].map((a) => `<tr><th scope="row">${chip(a)}</th><td class="num">${ev[a].hari}</td>${k.map((c) => `<td class="num">${fmt(ev[a][c], 2)}</td>`).join('')}</tr>`).join('') +
    `<tr><th scope="row">Uji-t Welch (p)</th><td></td>${k.map((c) => `<td class="num">${p(ev['uji_beda (Welch)'][c].p)}</td>`).join('')}</tr>`
  const kahar = s.peristiwa_negatif_terbesar.find((x) => x.judul.includes('Kahar'))
  return `
  <span class="eyebrow">Eksperimen 3</span>
  <h1>Sentimen berita dan saham AMMN</h1>
  <p class="lead">Setiap hari bursa diberi indeks sentimen: (jumlah judul positif − jumlah judul negatif) ÷ jumlah judul hari itu. Untuk menghindari look-ahead bias, berita yang terbit setelah penutupan bursa pukul 16.00 WIB dipetakan ke hari bursa berikutnya. Periode analisis ${tgl(s.periode[0])} sampai ${tgl(s.periode[1])}, ${fmt(s.hari_bursa)} hari bursa.</p>
  <section class="card">
    <div class="controls"><h2 style="margin:0 auto 0 0">Harga dan sentimen tiap minggu</h2>
      <div class="seg" role="group" aria-label="Berita yang dihitung"><button type="button" data-skor="skor_semua" aria-pressed="true">Semua berita</button><button type="button" data-skor="skor_non_pasar" aria-pressed="false">Hanya non-pasar</button></div></div>
    <p class="muted">Panel atas: harga penutupan mingguan. Panel bawah: indeks sentimen mingguan. Berita non-pasar adalah seluruh aspek selain Keuangan &amp; Saham (produksi, smelter, regulasi, lingkungan, K3, dan lainnya), dipakai untuk mengurangi kausalitas terbalik dari judul yang melaporkan harga.</p>
    <ul class="legend"><li><i style="background:var(--pos)"></i>minggu dominan positif</li><li><i style="background:var(--neg)"></i>minggu dominan negatif</li></ul>
    <div id="g-saham"></div>
  </section>
  <section class="card">
    <h2>Korelasi peringkat Spearman (ρ) indeks sentimen dan return</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Indeks sentimen hari t</th>${['Return t−1', 'Return t', 'Return t+1', 'Return t+1 s.d. t+3'].map((h) => `<th scope="col" class="num">${h}</th>`).join('')}</tr></thead>
    <tbody>${grup('Return mentah')}${korRows(s.korelasi_harian)}${grup('Return abnormal (model pasar terhadap IHSG)')}${korRows(s.korelasi_harian_abnormal)}</tbody></table></div>
    <p class="muted">Nilai hijau tebal signifikan pada α = 0,05. Ukuran sampel (hari bursa yang memiliki berita): ${fmt(s.korelasi_harian.label_semua['return_hari_ini (t)'].n)} hari untuk semua berita dan ${fmt(s.korelasi_harian.label_non_pasar['return_hari_ini (t)'].n)} hari untuk berita non-pasar.</p>
    <p class="finding"><b>Korelasi signifikan hanya muncul pada return hari yang sama, dan hanya jika judul berita pasar ikut dihitung.</b> Judul seperti "Saham AMMN melonjak 7,97%" ditulis setelah harga bergerak, sehingga korelasi ini mencerminkan kausalitas terbalik: harga memengaruhi berita. Setelah judul pasar dikeluarkan, sentimen berita tentang smelter, izin ekspor, atau perkara hukum tidak berkorelasi signifikan dengan return pada t maupun t+1 sampai t+3. Hasil yang sama diperoleh dengan return abnormal (uji robustness).</p>
  </section>
  <section class="card">
    <h2>Kontrol faktor pasar: model pasar terhadap IHSG</h2>
    <p>Sebagian variansi return AMMN merupakan risiko sistematis pasar. Untuk mengontrol faktor tersebut, semua uji diulang dengan <b>return abnormal</b>, yaitu residual return AMMN terhadap return yang diharapkan menurut model pasar (regresi OLS terhadap IHSG). Hasil estimasi dari ${fmt(mp.hari)} hari bursa: return AMMN = ${fmt(mp.alfa, 3)} + ${fmt(mp.beta, 2)} × return IHSG (R² = ${fmt(mp.r2, 2)}).</p>
    <p class="muted">β = ${fmt(mp.beta, 2)} adalah beta pasar: kenaikan 1% return IHSG berasosiasi dengan kenaikan rata-rata ${fmt(mp.beta, 2)}% return AMMN. R² = ${fmt(mp.r2, 2)} berarti IHSG menjelaskan sekitar ${fmt(mp.r2 * 100, 0)}% variansi return harian AMMN; sisanya adalah return abnormal, yaitu return AMMN − (${fmt(mp.alfa, 3)} + ${fmt(mp.beta, 2)} × return IHSG).</p>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Uji kausalitas Granger mingguan</h2>
      <p class="muted">H₀: lag deret pertama tidak menambah daya prediksi terhadap deret kedua. Isi tabel adalah p-value uji F untuk lag 1 dan 2, n = ${s.granger_mingguan.minggu} minggu.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Arah</th><th scope="col" class="num">Lag 1</th><th scope="col" class="num">Lag 2</th></tr></thead><tbody>
      ${grup('Return mentah', 3)}${grRows(s.granger_mingguan)}${grup('Return abnormal', 3)}${grRows(s.granger_mingguan_abnormal)}
      </tbody></table></div>
      <p>H₀ tidak ditolak pada kedua arah (p &gt; 0,05), baik untuk return mentah maupun return abnormal, sehingga tidak ada bukti kausalitas Granger.</p>
    </section>
    <section class="card">
      <h2>Event study berita non-pasar</h2>
      <p class="muted">Peristiwa = hari bursa dengan indeks sentimen non-pasar ≥ 0,5 (positif) atau ≤ −0,5 (negatif). Isi tabel adalah rata-rata return (%) pada hari peristiwa (t), t+1, dan return kumulatif t+1–t+3 (CAR).</p>
      <div class="table-wrap"><table class="table table--rapat"><thead><tr><th scope="col">Hari</th><th scope="col" class="num">Jumlah</th><th scope="col" class="num nowrap">t</th><th scope="col" class="num nowrap">t+1</th><th scope="col" class="num nowrap">t+1–t+3</th></tr></thead><tbody>
        ${grup('Return mentah')}${evRows(['r_t', 'r_t1', 'car_t1_t3'])}${grup('Return abnormal')}${evRows(['ar_t', 'ar_t1', 'car_ar_t1_t3'])}
      </tbody></table></div>
      <p>Uji-t Welch tidak menemukan perbedaan signifikan rata-rata return setelah peristiwa positif dan negatif, baik pada return mentah maupun return abnormal. Satu outlier yang menonjol adalah penghentian smelter karena keadaan kahar${kahar ? ` (${bulanTahun(kahar.hari)})` : ''}: return ${fmt(kahar?.r_t ?? NaN, 1)}% pada hari itu, atau ${fmt(kahar?.ar_t ?? NaN, 1)}% setelah dikoreksi IHSG.</p>
    </section>
  </div>
  <section class="card">
    <h2>Hari dengan berita non-pasar negatif terbanyak</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Hari bursa</th><th scope="col">Contoh judul</th><th scope="col" class="num">Judul</th><th scope="col" class="num">Return t</th><th scope="col" class="num">Abnormal t</th><th scope="col" class="num">Abnormal t+1 s.d. t+3</th></tr></thead>
    <tbody>${s.peristiwa_negatif_terbesar.map((r) => `<tr><td>${tgl(r.hari)}</td><td>${esc(r.judul)}</td><td class="num">${r.n}</td><td class="num">${fmt(r.r_t, 2)}</td><td class="num">${fmt(r.ar_t, 2)}</td><td class="num">${fmt(r.car_ar_t1_t3, 2)}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">Return abnormal = residual model pasar terhadap IHSG. Analisis ini terbatas pada judul berita dan satu emiten, dan belum mengontrol harga tembaga maupun emas dunia (omitted variable). Bukan rekomendasi investasi.</p>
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
  <span class="eyebrow">Demo</span>
  <h1>Uji model</h1>
  <p class="lead">Inferensi model TF-IDF + Logistic Regression dijalankan di sisi klien (browser), sehingga teks masukan tidak dikirim ke server. IndoBERT memiliki macro-F1 lebih tinggi, tetapi ukuran bobotnya sekitar 500 MB sehingga tidak praktis untuk deployment di halaman web. Setelah evaluasi, model ini dilatih ulang pada seluruh ${fmt(S.ringkasan.judul)} judul berlabel.</p>
  <section class="card">
    <label for="teks"><b>Judul berita</b></label>
    <textarea id="teks" rows="3" placeholder="Satu judul berita tentang AMMAN"></textarea>
    <div class="controls" style="margin-top:10px"><button class="btn" id="klasifikasi" type="button" disabled>Memuat model…</button></div>
    <p class="examples-label">Contoh judul</p>
    <div class="examples">${CONTOH.map((c) => `<button type="button">${esc(c)}</button>`).join('')}</div>
    <div id="hasil" aria-live="polite"></div>
  </section>
  <p class="muted">Model dilatih pada domain judul berita AMMAN 2023–2026. Kinerjanya pada data di luar distribusi pelatihan (out-of-distribution), misalnya emiten lain atau teks panjang, tidak dijamin.</p>`
}

async function cobaInit() {
  const btn = document.getElementById('klasifikasi'), ta = document.getElementById('teks'), out = document.getElementById('hasil')
  let siap = false
  const run = () => {
    const t = ta.value.trim()
    if (!t || !siap) return
    const s = model.predict(t, 'sentimen'), a = model.predict(t, 'aspek')
    const words = s.words.filter((w) => w.w > 0)
    out.innerHTML = `<div class="result">
      <div><span class="eyebrow">Sentimen</span><p class="verdict">${chip(s.label)}</p>${probBars(s.probs, (l) => SENT_WARNA[l])}
        ${words.length ? `<p class="muted">Fitur n-gram kata dengan kontribusi terbesar (bobot × TF-IDF) terhadap kelas "${s.label}":</p><ul class="words">${words.map((w) => `<li>${esc(w.term)}</li>`).join('')}</ul>` : ''}</div>
      <div><span class="eyebrow">Aspek</span><p class="verdict verdict--aspek">${esc(a.label)}</p>${probBars(a.probs.slice(0, 4), () => 'var(--ink-2)')}</div></div>`
  }
  // Pendengar dipasang sebelum model diunduh, supaya tombol contoh tidak mati
  // selama berkas model yang besar itu masih dalam perjalanan.
  btn.addEventListener('click', run)
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run() } })
  document.querySelectorAll('.examples button').forEach((b) => b.addEventListener('click', () => { ta.value = b.textContent; run() }))
  model ??= new Model(await fetch('aset/model.json').then((r) => r.json()))
  siap = true
  btn.disabled = false
  btn.textContent = 'Klasifikasi'
  if (ta.value.trim()) run() // contoh yang terlanjur diklik langsung dijalankan
}

// ---------------------------------------------------------------- Jelajah berita
function berita() {
  const aspek = [...new Set(S.berita.map((b) => b.aspek))].sort()
  return `
  <span class="eyebrow">Jelajah berita</span>
  <h1>${fmt(S.berita.length)} judul berlabel</h1>
  <p class="lead">Seluruh judul yang dipakai dalam penelitian beserta label sentimen dan aspeknya. Setiap judul terhubung ke artikel aslinya.</p>
  <section class="card">
    <div class="controls">
      <label>Cari judul<input type="search" id="q" placeholder="smelter, MSCI, dividen"></label>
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
    document.getElementById('jumlah').textContent = rows.length ? `${fmt(rows.length)} judul cocok` : 'Tidak ada judul yang cocok'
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
/** Diagram alur pipeline: tahap, skrip, berkas keluaran, dan jumlah data per tahap (S.alur dari ekspor_web.py). */
function alurData() {
  const a = S.alur, e = S.eksperimen
  const lebar = (n) => `${Math.max(1, (n / a.mentah) * 100).toFixed(1)}%`
  const bar = (...isi) => `<span class="fl-bar" aria-hidden="true">${isi.map(([n, k]) => `<i class="${k || ''}" style="width:${lebar(n)}"></i>`).join('')}</span>`
  const angka = (n, satuan, ekstra = '') => `<b>${fmt(n)}</b><span>${satuan}</span>${ekstra}`
  const berkas = (fs) => `<p class="fl-io"><span>Keluaran</span> ${fs.map((f) => `<code>${f}</code>`).join(' ')}</p>`
  const node = (no, nama, skrip, isi, keluar, hitung) => `
      <li class="fl-node">
        <span class="fl-no">${no}</span>
        <div class="fl-body">
          <p class="fl-head"><b>${nama}</b> ${skrip.map((x) => `<code>${x}</code>`).join(' ')}</p>
          <p>${isi}</p>
          ${berkas(keluar)}
        </div>
        <div class="fl-count">${hitung}</div>
      </li>`
  const buang = (isi) => `<li class="fl-drop">${isi}</li>`
  const kueri = Object.entries(a.kueri).map(([q, n]) => `${esc(q)} (${fmt(n)})`).join(', ')
  return `
    <ol class="flow">
      ${node('01', 'Pengumpulan berita', ['kumpul_berita.py'],
        `Google News RSS dengan empat kueri: ${kueri}. Pencarian dipecah per bulan, ${bulanTahun(S.ringkasan.dari)} sampai ${bulanTahun(S.ringkasan.sampai)}; judul yang sama dari kueri berbeda disimpan sekali.`,
        ['data/berita_mentah.csv'], angka(a.mentah, 'judul unik', bar([a.mentah])))}
      ${buang(`−${fmt(a.tidak_relevan)} judul tidak relevan (tidak menyebut AMMAN, AMMN, AMNT, Batu Hijau, Blok Elang, atau smelter Sumbawa Barat)${a.terlalu_pendek ? ` · −${fmt(a.terlalu_pendek)} judul kurang dari 4 kata` : ''}`)}
      ${node('02', 'Pra-pemrosesan dan deduplikasi', ['bersihkan.py', 'tambah_waktu.py'],
        `Normalisasi judul (sufiks nama media dan spasi ganda dihapus), penyaringan relevansi berbasis regex, lalu pengelompokan near-duplicate: kemiripan kosinus TF-IDF karakter 3–5 ≥ 0,6 dalam jendela 7 hari dihitung sebagai satu peristiwa. Jam terbit WIB ditambahkan untuk ${fmt(a.jam_terbit)} judul.`,
        ['data/berita.csv'], angka(a.bersih, `judul · ${fmt(a.bersih_peristiwa)} peristiwa`, bar([a.bersih])))}
      ${buang(`−${fmt(a.dibuang_anotasi)} judul diberi label "buang" saat anotasi karena tidak membahas Amman Mineral`)}
      ${node('03', 'Anotasi', ['label_awal/*.txt', 'gabung_label.py'],
        `Satu label sentimen (3 kelas) dan satu label aspek (7 kelas) per judul sesuai <a href="penelitian/pedoman_label.md" target="_blank" rel="noopener">pedoman anotasi</a>. Anotasi awal dibantu LLM; label data uji ${sudahDiperiksa() ? 'divalidasi manual' : 'belum divalidasi manual'}.`,
        ['data/berita_label.csv'], angka(a.berlabel, `judul · ${fmt(a.berlabel_peristiwa)} peristiwa`, bar([a.berlabel])))}
      ${node('04', 'Pembagian data', ['gabung_label.py'],
        `Group split per peristiwa dengan stratifikasi sentimen, porsi uji 25%, seed 42. Pembagian dikunci agar tetap sama di setiap eksekusi ulang; judul near-duplicate selalu berada di sisi yang sama (mencegah data leakage).`,
        ['data/pembagian.csv', 'data/periksa_data_uji.xlsx'],
        `<b>${fmt(a.latih)} <small>/</small> ${fmt(a.uji)}</b><span>latih (${fmt(a.latih_peristiwa)} peristiwa) / uji (${fmt(a.uji_peristiwa)} peristiwa)</span>${bar([a.latih], [a.uji, 'uji'])}`)}
      ${node('05', 'Pelatihan dan evaluasi model', ['eksperimen.py'],
        `${e.sentimen.urutan.length} metode sentimen dan ${e.aspek.urutan.length} metode aspek dilatih pada data latih dan dievaluasi pada data uji hold-out: macro-F1, CI 95% bootstrap, uji McNemar. Validasi silang 5-fold berbasis grup menghasilkan prediksi out-of-fold untuk seluruh judul.`,
        ['hasil/hasil_eksperimen.json', 'hasil/prediksi_cv.csv'], angka(e.data.uji, 'judul uji untuk metrik'))}
      <li class="fl-side">
        <p class="fl-head"><b>Data pasar</b> <code>kumpul_saham.py</code></p>
        <p>Harga penutupan harian AMMN.JK sejak IPO (${tglPendek(a.saham_dari)}) dan IHSG (^JKSE) dari Yahoo Finance.</p>
        ${berkas(['data/saham_ammn.csv', 'data/ihsg.csv'])}
        <div class="fl-count">${angka(a.hari_bursa, 'hari bursa AMMN')}</div>
      </li>
      ${node('06', 'Analisis statistik terhadap saham', ['analisis_saham.py'],
        `Judul dipetakan ke hari bursa (terbit setelah 16.00 WIB masuk hari bursa berikutnya), lalu dihitung indeks sentimen harian dan mingguan. Uji: korelasi Spearman, kausalitas Granger, event study, dan return abnormal dari model pasar terhadap IHSG.`,
        ['hasil/hasil_saham.json', 'hasil/indeks_harian.csv'], angka(a.judul_hari_bursa, `judul pada ${fmt(a.hari_bursa)} hari bursa`))}
      ${node('07', 'Ekspor ke website', ['ekspor_web.py'],
        `TF-IDF + Logistic Regression dilatih ulang pada seluruh judul berlabel dan diekspor untuk inferensi di browser. Ringkasan data dan hasil kedua analisis diekspor untuk halaman situs.`,
        ['aset/model.json', 'aset/situs.json'], angka(a.berlabel, 'judul untuk model browser'))}
    </ol>`
}

function metode() {
  return `
  <span class="eyebrow">Metode</span>
  <h1>Metode penelitian</h1>
  <p class="lead">Pipeline penelitian terdiri dari tujuh tahap, dari pengumpulan data sampai analisis statistik terhadap harga saham. Setiap tahap berupa skrip Python di folder <code>penelitian/</code> dengan seed tetap, sehingga hasilnya reproducible.</p>
  <section class="card">
    <h2>Alur data dan proses</h2>
    <p class="muted">Setiap tahap: skrip di folder <code>penelitian/</code>, berkas keluarannya, dan jumlah data yang tersisa. Panjang batang sebanding dengan jumlah judul mentah (${fmt(S.alur.mentah)}).</p>
    ${alurData()}
  </section>
  <section class="card">
    <h2>Rincian metode per tahap</h2>
    <ol class="steps">
      <li><b>Pengumpulan data.</b> RSS Google News dengan empat kata kunci: "Amman Mineral", "AMMN saham", "smelter Amman", dan "Amman Batu Hijau". Pencarian dipecah per bulan dari Januari 2023 sampai Desember 2026 karena satu pencarian dibatasi 100 hasil. Harga harian AMMN.JK dan IHSG (^JKSE) diambil dari Yahoo Finance.</li>
      <li><b>Pra-pemrosesan dan deduplikasi.</b> Penyaringan relevansi berbasis aturan: judul dipakai jika memuat AMMAN, AMMN, AMNT, Batu Hijau, Blok Elang, atau smelter Sumbawa Barat, dan terdiri dari minimal 4 kata. Judul near-duplicate dalam jendela tujuh hari dikelompokkan menjadi satu peristiwa jika kemiripan kosinus TF-IDF karakternya ≥ 0,6.</li>
      <li><b>Anotasi.</b> Satu label sentimen dan satu label aspek per judul berdasarkan pedoman anotasi tertulis. Anotasi awal dibuat dengan bantuan large language model (LLM); label data uji ${sudahDiperiksa() ? 'sudah divalidasi manual satu per satu' : 'belum divalidasi manual'}.</li>
      <li><b>Pembagian data.</b> Group split per peristiwa dengan stratifikasi sentimen; sekitar 25% judul menjadi data uji (seed 42), sehingga judul near-duplicate tidak muncul di data latih dan data uji sekaligus (mencegah data leakage).</li>
      <li><b>Pelatihan model.</b> Lexicon InSet dengan ambang yang dioptimasi pada data latih; fitur TF-IDF n-gram kata 1–2 dan karakter 3–5 dengan Logistic Regression; sentence embedding paraphrase-multilingual-MiniLM dengan Logistic Regression; model sentimen RoBERTa pra-latih tanpa fine-tuning; dan fine-tuning IndoBERT-base (4 epoch untuk sentimen, 5 untuk aspek, learning rate 3e-5, batch size 16, panjang maksimum 64 token, 3 seed).</li>
      <li><b>Evaluasi.</b> Akurasi, macro-F1, F1 per kelas, interval kepercayaan 95% (bootstrap), uji McNemar untuk dua metode teratas, dan validasi silang 5-fold berbasis grup.</li>
      <li><b>Analisis statistik terhadap saham.</b> Indeks sentimen harian dan mingguan, korelasi peringkat Spearman dengan return t−1 sampai t+3, uji kausalitas Granger mingguan dua arah, dan event study untuk berita non-pasar. Semua uji diulang dengan return abnormal dari model pasar terhadap IHSG sebagai uji robustness.</li>
    </ol>
  </section>
  <section class="card">
    <h2>Rumus yang dipakai</h2>
    <p><b>Macro-F1</b> = rata-rata F1 tiap kelas, dengan F1 = 2 × presisi × recall ÷ (presisi + recall).</p>
    <p><b>TF-IDF</b>: bobot istilah = (1 + ln tf) × idf, dengan idf = ln((1 + n) ÷ (1 + df)) + 1, lalu tiap vektor dinormalkan L2.</p>
    <p><b>Indeks sentimen</b> hari t = (jumlah judul positif − jumlah judul negatif) ÷ jumlah judul hari t, nilainya antara −1 dan +1.</p>
    <p><b>Return</b> hari t = (harga penutupan t ÷ harga penutupan t−1 − 1) × 100%.</p>
    <p><b>Return abnormal</b> hari t = return AMMN − (α + β × return IHSG), dengan α dan β dari regresi OLS return harian AMMN atas return IHSG.</p>
  </section>
  <section class="card">
    <h2>Keterbatasan</h2>
    <ul>
      <li>Unit analisis hanya judul, tanpa isi artikel. Cakupan Google News tidak lengkap, sehingga terdapat potensi bias seleksi.</li>
      <li>Ukuran data uji kecil (n = ${fmt(S.eksperimen.data.uji)}) sehingga interval kepercayaan masih lebar. Kelas K3 &amp; Insiden hanya memiliki ${S.eksperimen.data.aspek_uji['K3 & Insiden'] ?? 0} judul uji.</li>
      <li>Label data latih dianotasi dengan bantuan LLM tanpa validasi menyeluruh dan tanpa uji reliabilitas antar-anotator (misalnya Cohen's kappa), sehingga bias anotasi dapat terbawa ke model.</li>
      <li>Analisis saham sudah mengontrol faktor pasar (IHSG), tetapi belum mengontrol harga tembaga dan emas dunia (potensi omitted variable bias).</li>
    </ul>
  </section>`
}

// ---------------------------------------------------------------- Router
const PAGES = {
  beranda: [beranda, berandaInit], data: [data, dataCharts], model: [modelPage, modelCharts], saham: [saham, sahamCharts],
  coba: [coba, cobaInit], berita: [berita, beritaInit], metode: [metode],
}

let tutup // pembersih halaman sebelumnya (dipakai presentasi)

function route(animasi = true) {
  const [id, sub] = (location.hash.slice(1) || 'beranda').split('/')
  tutup?.()
  tutup = null
  if (id === 'presentasi') {
    tutup = bukaPresentasi(main, S, Number(sub) || 1)
    document.querySelectorAll('.top nav a').forEach((a) => a.removeAttribute('aria-current'))
    return
  }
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
    const id = (location.hash.slice(1) || 'beranda').split('/')[0]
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
}).catch(() => { main.innerHTML = '<p class="note">Data gagal dimuat. Jalankan situs lewat server lokal, misalnya <code>python -m http.server</code>.</p>' })
