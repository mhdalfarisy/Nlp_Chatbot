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
      <h1>Nada berita <span class="grad">AMMAN</span>, dibaca mesin</h1>
      <p class="lead">${fmt(r.judul)} judul berita tentang AMMAN terbit di ${fmt(r.media)} media antara ${tgl(r.dari)} dan ${tgl(r.sampai)}. Semuanya diberi label sentimen dan aspek, lalu beberapa metode NLP diadu untuk menebak label itu sendiri. Pertanyaan penutupnya: apakah nada berita nyambung dengan harga saham AMMN di bursa?</p>
      <div class="cta"><a class="btn" href="#coba">Coba sendiri →</a><a class="btn btn--line" href="#model">Perbandingan metode</a><a class="btn btn--line" href="#presentasi">Mode presentasi</a></div>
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
    <div class="stat">${angka(k.label_non_pasar['return_besok (t+1)'].rho, 2)}<span>korelasi berita non-pasar dengan return besok</span></div>
  </div>
  <div class="grid2">
    <section class="card">
      <h2>Kenapa AMMAN</h2>
      <p>AMMAN menambang tembaga dan emas di Batu Hijau, Sumbawa Barat, dan punya smelter sendiri tidak jauh dari tambangnya. Ukurannya nomor dua di Indonesia. Sejak melantai di bursa pada Juli 2023, namanya nyaris tidak pernah absen dari kanal ekonomi: laba kuartalan, izin ekspor konsentrat, smelter yang berhenti karena keadaan kahar, didepak dari indeks MSCI, sampai komisarisnya jadi tersangka.</p>
      <p>Pertanyaan yang ingin saya jawab sebetulnya sederhana. Kalau semua judul itu dikumpulkan jadi satu, nadanya condong ke mana, dan topik apa yang paling ramai? Membaca seribu judul satu per satu jelas bukan pilihan, jadi pekerjaan itu diserahkan ke model.</p>
    </section>
    <section class="card">
      <h2>Tiga pertanyaan</h2>
      <ol class="questions">
        <li>Metode mana yang paling jitu menebak sentimen judul berita AMMAN: kamus sentimen, pembelajaran mesin klasik, model siap pakai dari internet, atau transformer yang dilatih ulang?</li>
        <li>Seberapa jauh aspek berita (keuangan, produksi, smelter, regulasi, lingkungan, K3) bisa dikenali otomatis, dan aspek mana yang paling banyak kabar buruknya?</li>
        <li>Apakah sentimen berita berhubungan dengan return saham AMMN, atau bahkan bisa meramalnya?</li>
      </ol>
    </section>
  </div>
  <section class="card">
    <h2>Tiga temuan</h2>
    <ul class="findings">
      <li><div><b>${esc(b.name)}</b> menang untuk sentimen dengan macro-F1 ${fmt(b.macro_f1, 3)} (rentang 95% ${fmt(b.ci95_macro_f1[0], 3)}–${fmt(b.ci95_macro_f1[1], 3)}). Kamus InSet cuma sampai ${fmt(S.eksperimen.sentimen.metode['Lexicon InSet'].macro_f1, 3)}, sebab kata "naik", "turun", dan "lepas" punya arti lain di berita bursa. <a href="#model">Lihat perbandingannya</a></div></li>
      <li><div>Aspek jauh lebih mudah ditebak, macro-F1 ${fmt(a.macro_f1, 3)} lewat ${esc(a.name)}${(() => { const t = S.eksperimen.aspek.mcnemar_terbaik_vs_kedua; return t.p >= 0.05 ? `, dan selisihnya dengan ${esc(t.b)} belum terbukti nyata (${pTxt(t.p)}), jadi untuk aspek model ringan sudah cukup` : '' })()}. Separuh pemberitaan jatuh ke <b>Keuangan &amp; Saham</b>, dan dari aspek itu pula kabar negatif paling banyak datang. <a href="#data">Lihat sebarannya</a></div></li>
      <li><div>Sentimen dan return memang bergerak bareng di <b>hari yang sama</b> (ρ = ${fmt(k.label_semua['return_hari_ini (t)'].rho, 3)}, ${pTxt(k.label_semua['return_hari_ini (t)'].p)}), tapi hubungan itu lenyap begitu judul pasar dibuang (ρ = ${fmt(k.label_non_pasar['return_hari_ini (t)'].rho, 3)}). Arahnya justru kebalikan dari dugaan awal: harga bergerak lebih dulu, beritanya menyusul. Untuk menebak return besok, sentimen tidak membantu, termasuk setelah gerak IHSG dikeluarkan. <a href="#saham">Lihat uji sahamnya</a></div></li>
    </ul>
    ${sudahDiperiksa() ? '' : '<p class="note"><b>Status label:</b> label data uji masih usulan mesin dan sedang saya periksa ulang satu per satu. Angka di situs ini diperbarui begitu pemeriksaan itu selesai.</p>'}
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
  <h1>Apa saja yang diberitakan</h1>
  <p class="lead">Judul diambil dari Google News memakai empat kata kunci, dipecah bulan per bulan. Hasil tangkapannya lalu disaring: judul yang ternyata tidak membahas AMMAN, halaman data saham, lowongan kerja, dan hasil turnamen tenis yang ikut terjaring, semuanya dibuang. Judul yang sama dari banyak media digabung jadi satu peristiwa, dan tersisa ${fmt(r.peristiwa)} peristiwa.</p>
  <section class="card">
    <h2>Jumlah judul per bulan</h2>
    <p class="muted">Lonjakannya mulai pertengahan 2026, berbarengan dengan AMMN didepak dari indeks MSCI, perkara hukum komisaris, dan peresmian bandara. Jangan dibaca mentah-mentah: Google News menyimpan berita baru jauh lebih lengkap daripada berita lama, jadi tinggi kolom antartahun tidak benar-benar sebanding.</p>
    <div id="g-bulanan"></div>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Sentimen tiap aspek</h2>
      <p class="muted">Penilaiannya dari kacamata perusahaan. Kabar baik, kabar buruk, atau sekadar pemberitahuan.</p>
      <div id="g-aspek"></div>
    </section>
    <section class="card">
      <h2>Media paling rajin memberitakan</h2>
      <table class="table"><thead><tr><th scope="col">Media</th><th scope="col" class="num">Judul</th></tr></thead>
      <tbody>${media.map(([m, n]) => `<tr><th scope="row">${esc(m)}</th><td class="num">${fmt(n)}</td></tr>`).join('')}</tbody></table>
    </section>
  </div>
  <section class="card">
    <h2>Pelabelan</h2>
    <p>Tiap judul dapat satu sentimen dan satu aspek, mengikuti <a href="penelitian/pedoman_label.md" target="_blank" rel="noopener">pedoman tertulis</a> supaya keputusannya tidak berubah-ubah di tengah jalan. Label pertama dibuat dengan bantuan model bahasa besar. Khusus data uji, label itu ${sudahDiperiksa() ? 'sudah saya periksa ulang satu per satu' : 'sedang saya periksa ulang satu per satu, dan angka di situs ini menyusul setelahnya'}. Skor model dihitung dari data uji saja, tidak pernah dari data latih.</p>
    <table class="table"><thead><tr><th scope="col">Bagian</th><th scope="col" class="num">Judul</th></tr></thead><tbody>
      <tr><th scope="row">Data latih</th><td class="num">${fmt(S.eksperimen.data.latih)}</td></tr>
      <tr><th scope="row">Data uji (dibagi per peristiwa, supaya judul kembar tidak bocor)</th><td class="num">${fmt(S.eksperimen.data.uji)}</td></tr>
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
    return `Uji McNemar untuk dua metode teratas, ${esc(t.a)} lawan ${esc(t.b)}: ${t.hanya_a_benar} judul hanya benar di tangan yang pertama, ${t.hanya_b_benar} hanya benar di tangan yang kedua, ${pTxt(t.p)}.${t.p < 0.05 ? ' Selisihnya nyata.' : ' Selisih sebesar itu belum bisa disebut nyata.'}`
  }
  const b = best('sentimen')
  const asp = Object.keys(e.aspek.metode[e.aspek.urutan[0]].f1_per_kelas)
  return `
  <span class="eyebrow">Eksperimen 1 dan 2</span>
  <h1>Metode mana yang paling jitu?</h1>
  <p class="lead">${e.sentimen.urutan.length} metode diadu dengan data yang persis sama: ${fmt(e.data.latih)} judul untuk latihan, ${fmt(e.data.uji)} judul untuk ujian. Angka yang dipakai macro-F1, yaitu rata-rata F1 tiap kelas, supaya kelas negatif yang jumlahnya paling sedikit tetap dihitung sama berat.</p>
  <section class="card">
    <h2>Sentimen: macro-F1 dan rentang 95%</h2>
    <p class="muted">Garis mendatarnya rentang hasil bootstrap 2.000 kali. Kalau dua rentang saling bertumpuk, selisih skornya belum tentu berarti apa-apa.</p>
    <div id="g-sentimen"></div>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Macro-F1</th>${SENT.map((s) => `<th scope="col" class="num">F1 ${s}</th>`).join('')}</tr></thead>
    <tbody>${e.sentimen.urutan.map(row('sentimen')).join('')}</tbody></table></div>
    <p class="finding">${mc('sentimen')}</p>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Matriks kebingungan: ${esc(b.name)}</h2>
      <p class="muted">Baris adalah label sebenarnya, kolom tebakan model. Yang paling sering tertukar netral dengan positif, biasanya di judul soal progres smelter dan rencana IPO.</p>
      <div id="g-cm"></div>
    </section>
    <section class="card">
      <h2>Kenapa kamus sentimen umum keok</h2>
      <p>Di kamus umum, "turun" dihitung negatif dan "naik" positif. Repotnya, judul seperti "Bos AMMN borong saham saat harga turun" justru kabar baik, sedangkan "lepas saham" oleh pemiliknya kabar buruk walaupun tidak memuat satu pun kata negatif. Model siap pakai kena masalah serupa: ia dilatih dari ulasan produk, lalu disuruh membaca bahasa pasar modal.</p>
      <p>Model yang dilatih memakai judul AMMAN sendiri hafal kosakata yang dipakai wartawan bursa: <i>ARB</i>, <i>didepak MSCI</i>, <i>top losers</i>, <i>buyback</i>, <i>borong</i>.</p>
    </section>
  </div>
  <section class="card">
    <h2>Aspek: tujuh kelas</h2>
    <p class="muted">Aspek lebih gampang ditebak karena penandanya terang-terangan. Judul soal smelter hampir selalu menyebut kata smelter, judul soal royalti menyebut royalti.</p>
    <div id="g-aspek-model"></div>
    <div class="table-wrap"><table class="table table--rapat"><thead><tr><th scope="col">Metode</th><th scope="col" class="num">Akurasi</th><th scope="col" class="num">Macro-F1</th>${asp.map((s) => `<th scope="col" class="num">${esc(s)}</th>`).join('')}</tr></thead>
    <tbody>${e.aspek.urutan.map(row('aspek')).join('')}</tbody></table></div>
    <p class="finding">${mc('aspek')} Aspek K3 &amp; Insiden cuma kebagian ${S.eksperimen.data.aspek_uji['K3 & Insiden'] ?? 0} judul uji, jadi F1 kelas itu bisa melompat hanya gara-gara satu tebakan.</p>
  </section>
  <section class="card">
    <h2>Judul yang ditebak meleset (${esc(b.name)})</h2>
    <p class="muted">Lima belas contoh. Sebagian memang judul yang saya sendiri ragu waktu melabelinya, terutama kabar IPO yang kelebihan permintaan: informasi atau kabar baik?</p>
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
  <h1>Apakah berita menggerakkan saham AMMN?</h1>
  <p class="lead">Tiap hari bursa dapat satu angka sentimen: jumlah judul positif dikurangi judul negatif, dibagi seluruh judul hari itu. Berita yang terbit setelah bursa tutup pukul 16.00 WIB dihitung ke hari bursa berikutnya, sebab pasar belum sempat bereaksi. Periodenya ${tgl(s.periode[0])} sampai ${tgl(s.periode[1])}, ${fmt(s.hari_bursa)} hari bursa.</p>
  <section class="card">
    <div class="controls"><h2 style="margin:0 auto 0 0">Harga dan sentimen tiap minggu</h2>
      <div class="seg" role="group" aria-label="Berita yang dihitung"><button type="button" data-skor="skor_semua" aria-pressed="true">Semua berita</button><button type="button" data-skor="skor_non_pasar" aria-pressed="false">Hanya non-pasar</button></div></div>
    <p class="muted">Dua panel, satu sumbu waktu. Yang dimaksud "non-pasar" adalah semua aspek selain Keuangan &amp; Saham, yaitu berita soal produksi, smelter, regulasi, lingkungan, K3, dan manajemen.</p>
    <ul class="legend"><li><i style="background:var(--pos)"></i>minggu dominan positif</li><li><i style="background:var(--neg)"></i>minggu dominan negatif</li></ul>
    <div id="g-saham"></div>
  </section>
  <section class="card">
    <h2>Korelasi Spearman sentimen dengan return</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Indeks sentimen hari t</th>${['Return t−1', 'Return t', 'Return t+1', 'Return t+1 s.d. t+3'].map((h) => `<th scope="col" class="num">${h}</th>`).join('')}</tr></thead>
    <tbody>${grup('Return biasa')}${korRows(s.korelasi_harian)}${grup('Return abnormal (gerak IHSG dikeluarkan)')}${korRows(s.korelasi_harian_abnormal)}</tbody></table></div>
    <p class="muted">Angka hijau tebal berarti p &lt; 0,05. Hari bursa yang ada beritanya: ${fmt(s.korelasi_harian.label_semua['return_hari_ini (t)'].n)} hari untuk semua berita, ${fmt(s.korelasi_harian.label_non_pasar['return_hari_ini (t)'].n)} hari untuk non-pasar.</p>
    <p class="finding"><b>Hubungannya cuma muncul di hari yang sama, dan cuma kalau judul pasar ikut dihitung.</b> Itu wajar. Judul semacam "Saham AMMN melonjak 7,97%" baru ditulis setelah harganya naik, jadi yang terukur sebenarnya harga yang tercermin di berita, bukan berita yang menggerakkan harga. Begitu judul pasar dikeluarkan, sentimen berita soal smelter, izin ekspor, atau perkara hukum tidak lagi berhubungan dengan return, baik di hari itu maupun hari-hari sesudahnya. Dikoreksi dengan IHSG pun polanya tidak berubah.</p>
  </section>
  <section class="card">
    <h2>Kalau yang bergerak seluruh bursa</h2>
    <p>Waktu IHSG merah, AMMN ikut merah, mau beritanya sebagus apa pun. Supaya gerak pasar itu tidak terhitung sebagai efek berita, semua uji diulang sekali lagi memakai <b>return abnormal</b>, yaitu sisa return AMMN yang tidak bisa dijelaskan oleh IHSG. Dari ${fmt(mp.hari)} hari bursa: return AMMN = ${fmt(mp.alfa, 3)} + ${fmt(mp.beta, 2)} × return IHSG (R² = ${fmt(mp.r2, 2)}).</p>
    <p class="muted">Beta ${fmt(mp.beta, 2)} artinya AMMN rata-rata bergerak ${fmt(mp.beta, 1)} kali lebih kencang daripada IHSG, dan IHSG sendiri menjelaskan sekitar ${fmt(mp.r2 * 100, 0)}% naik-turun return hariannya. Sisanya, termasuk kalau memang ada efek berita, tertinggal di return abnormal: return AMMN − (${fmt(mp.alfa, 3)} + ${fmt(mp.beta, 2)} × return IHSG).</p>
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Uji Granger mingguan</h2>
      <p class="muted">Apakah nilai beberapa minggu sebelumnya membantu menebak yang satunya? Isi tabel adalah nilai p, dihitung dari ${s.granger_mingguan.minggu} minggu.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Arah</th><th scope="col" class="num">Lag 1</th><th scope="col" class="num">Lag 2</th></tr></thead><tbody>
      ${grup('Return biasa', 3)}${grRows(s.granger_mingguan)}${grup('Return abnormal', 3)}${grRows(s.granger_mingguan_abnormal)}
      </tbody></table></div>
      <p>Tidak ada satu arah pun yang lolos, baik dengan return biasa maupun return abnormal. Sentimen minggu lalu tidak membantu menebak return minggu ini, dan sebaliknya juga tidak.</p>
    </section>
    <section class="card">
      <h2>Studi peristiwa berita non-pasar</h2>
      <p class="muted">Hari bursa dengan berita non-pasar yang condongnya jelas, positif (skor ≥ 0,5) atau negatif (≤ −0,5). Rata-rata return dalam persen pada hari berita (t), sehari sesudahnya (t+1), dan tiga hari sesudahnya (t+1–t+3).</p>
      <div class="table-wrap"><table class="table table--rapat"><thead><tr><th scope="col">Hari</th><th scope="col" class="num">Jumlah</th><th scope="col" class="num nowrap">t</th><th scope="col" class="num nowrap">t+1</th><th scope="col" class="num nowrap">t+1–t+3</th></tr></thead><tbody>
        ${grup('Return biasa')}${evRows(['r_t', 'r_t1', 'car_t1_t3'])}${grup('Return abnormal')}${evRows(['ar_t', 'ar_t1', 'car_ar_t1_t3'])}
      </tbody></table></div>
      <p>Rata-rata return sesudah hari berkabar baik dan hari berkabar buruk tidak berbeda nyata, juga setelah dikoreksi ke IHSG. Pengecualian yang benar-benar terasa cuma satu, yaitu smelter berhenti karena keadaan kahar${kahar ? ` (${bulanTahun(kahar.hari)})` : ''}: return ${fmt(kahar?.r_t ?? NaN, 1)}% di hari itu, atau ${fmt(kahar?.ar_t ?? NaN, 1)}% setelah gerak IHSG dikeluarkan.</p>
    </section>
  </div>
  <section class="card">
    <h2>Hari dengan berita non-pasar negatif terbanyak</h2>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">Hari bursa</th><th scope="col">Contoh judul</th><th scope="col" class="num">Judul</th><th scope="col" class="num">Return t</th><th scope="col" class="num">Abnormal t</th><th scope="col" class="num">Abnormal t+1 s.d. t+3</th></tr></thead>
    <tbody>${s.peristiwa_negatif_terbesar.map((r) => `<tr><td>${tgl(r.hari)}</td><td>${esc(r.judul)}</td><td class="num">${r.n}</td><td class="num">${fmt(r.r_t, 2)}</td><td class="num">${fmt(r.ar_t, 2)}</td><td class="num">${fmt(r.car_ar_t1_t3, 2)}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">Return abnormal = return AMMN dikurangi bagian yang bisa dijelaskan IHSG. Yang perlu diingat waktu membaca tabel ini: datanya cuma judul, cuma satu saham, dan belum dikoreksi ke harga tembaga maupun emas dunia. Bukan rekomendasi investasi.</p>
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
  <h1>Uji dengan judul buatan Anda</h1>
  <p class="lead">Yang berjalan di halaman ini TF-IDF + Logistic Regression, seluruhnya di dalam browser Anda, jadi tidak ada teks yang dikirim ke server mana pun. IndoBERT memang sedikit lebih akurat, tapi ukurannya sekitar 500 MB dan terlalu berat untuk dibuka lewat halaman web. Setelah evaluasi selesai, model ini dilatih ulang memakai semua ${fmt(S.ringkasan.judul)} judul berlabel.</p>
  <section class="card">
    <label for="teks"><b>Judul berita</b></label>
    <textarea id="teks" rows="3" placeholder="Tulis atau tempel satu judul berita tentang AMMAN"></textarea>
    <div class="controls" style="margin-top:10px"><button class="btn" id="klasifikasi" type="button" disabled>Memuat model…</button></div>
    <p class="examples-label">Atau ambil salah satu contoh</p>
    <div class="examples">${CONTOH.map((c) => `<button type="button">${esc(c)}</button>`).join('')}</div>
    <div id="hasil" aria-live="polite"></div>
  </section>
  <p class="muted">Model ini cuma pernah melihat judul berita AMMAN 2023 sampai 2026. Begitu diberi nama perusahaan lain atau kalimat yang panjang, tebakannya gampang meleset.</p>`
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
        ${words.length ? `<p class="muted">Kata yang paling menarik tebakan ke "${s.label}":</p><ul class="words">${words.map((w) => `<li>${esc(w.term)}</li>`).join('')}</ul>` : ''}</div>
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
  <p class="lead">Seluruh judul yang dipakai di penelitian ini, lengkap dengan label sentimen dan aspeknya. Klik judulnya untuk membuka berita aslinya di media masing-masing.</p>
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
function metode() {
  return `
  <span class="eyebrow">Metode</span>
  <h1>Cara kerjanya</h1>
  <p class="lead">Tujuh langkah, dari mengetik kata kunci di Google News sampai menguji sentimen ke harga saham. Seluruh skripnya ada di folder <code>penelitian/</code> dan bisa dijalankan ulang berurutan.</p>
  <section class="card">
    <ol class="steps">
      <li><b>Mengumpulkan.</b> RSS Google News dengan empat kata kunci: "Amman Mineral", "AMMN saham", "smelter Amman", dan "Amman Batu Hijau". Permintaannya dipecah per bulan dari Januari 2023 sampai Desember 2026, sebab satu permintaan hanya mengembalikan 100 hasil dan berita lama pasti terpotong. Harga harian AMMN.JK dan IHSG (^JKSE) diambil dari Yahoo Finance.</li>
      <li><b>Membersihkan.</b> Judul baru dipakai kalau menyebut AMMAN, AMMN, AMNT, Batu Hijau, atau Blok Elang. Judul mirip yang terbit dalam rentang tujuh hari dikelompokkan memakai kemiripan TF-IDF karakter di atas 0,6, supaya satu peristiwa tidak terhitung sepuluh kali.</li>
      <li><b>Melabeli.</b> Satu sentimen dan satu aspek per judul, mengikuti pedoman tertulis. Label awal dibantu model bahasa besar, lalu label data uji ${sudahDiperiksa() ? 'diperiksa manusia satu per satu' : 'diperiksa manusia, dan pemeriksaan itu belum rampung'}.</li>
      <li><b>Membagi data.</b> Seperempat peristiwa disisihkan jadi data uji. Pembagiannya per peristiwa, bukan per judul, supaya judul kembar tidak nongol di dua sisi sekaligus.</li>
      <li><b>Melatih model.</b> Lexicon InSet dengan ambang disetel di data latih; TF-IDF kata 1–2 dan karakter 3–5 plus Logistic Regression; embedding paraphrase-multilingual-MiniLM plus Logistic Regression; satu model sentimen Indonesia siap pakai tanpa dilatih ulang; dan IndoBERT-base yang dilatih ulang (4 epoch untuk sentimen, 5 untuk aspek, lr 3e-5, batch 16, panjang 64 token, 3 seed).</li>
      <li><b>Mengukur.</b> Akurasi, macro-F1, F1 tiap kelas, rentang kepercayaan bootstrap 95%, dan uji McNemar untuk dua metode teratas.</li>
      <li><b>Menguji ke saham.</b> Indeks sentimen harian dan mingguan, korelasi Spearman dengan return t−1 sampai t+3, uji Granger mingguan dua arah, dan studi peristiwa untuk berita non-pasar. Semuanya diulang sekali lagi memakai return abnormal terhadap IHSG.</li>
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
      <li>Yang dibaca cuma judul, bukan isi artikelnya, dan Google News tidak memuat semua berita yang pernah terbit.</li>
      <li>Data uji ${fmt(S.eksperimen.data.uji)} judul terhitung kecil. Rentang kepercayaannya masih lebar, dan kelas K3 &amp; Insiden nyaris kosong.</li>
      <li>Label data latih dibuat dengan bantuan mesin dan hanya diperiksa sekilas, jadi bias pelabelan masih mungkin ikut terbawa ke model.</li>
      <li>Analisis sahamnya sudah dikoreksi ke IHSG, tapi belum ke harga tembaga maupun emas dunia, padahal keduanya jelas berpengaruh ke AMMAN.</li>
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
