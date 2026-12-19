// Halaman Presentasi: slide 16:9 layar penuh yang angkanya dibaca dari aset/situs.json,
// sama seperti halaman lain. Kendali: panah kiri/kanan, spasi, Home/End, F (layar penuh),
// N (catatan pembicara), Esc (keluar), atau geser di layar sentuh.

import { SENT, SENT_WARNA, fmt, probBars } from './grafik.js'
import { Model } from './model.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const chip = (s) => `<span class="chip chip--${s}">${s}</span>`
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const bulanTahun = (s) => { const [y, m] = s.split('-'); return `${BULAN[m - 1]} ${y}` }
const tglPanjang = (s) => { const [y, m, d] = s.split('-'); return `${Number(d)} ${BULAN[m - 1]} ${y}` }
const f3 = (v) => fmt(v, 3)
const pTxt = (v) => v < 0.001 ? 'p < 0,001' : `p = ${fmt(v, 3)}`

let modelP
const muatModel = () => (modelP ??= fetch('aset/model.json').then((r) => r.json()).then((j) => new Model(j)))

const CARA = {
  'Lexicon InSet': ['Lexicon-based: jumlah bobot polaritas kata (lexicon InSet)', 'Ambang saja'],
  'TF-IDF + LogReg': ['Fitur TF-IDF n-gram kata dan karakter + regresi logistik', 'Ya'],
  'Embedding multilingual + LogReg': ['Sentence embedding MiniLM multilingual + regresi logistik', 'Ya'],
  'RoBERTa sentimen Indonesia (w11wo) (tanpa latih)': ['Model pra-latih (korpus ulasan produk) tanpa fine-tuning', 'Tidak'],
  'IndoBERT fine-tune': ['Fine-tuning IndoBERT-base, 3 seed', 'Ya'],
}
const namaPendek = (n) => n.replace(' (w11wo) (tanpa latih)', ' pra-latih')

/** Garis harga mingguan AMMN. Garis memakai SVG yang direntang, titik sentimen memakai HTML supaya tetap bulat. */
function hargaHtml(rows) {
  const lo = Math.min(...rows.map((r) => r.close)), hi = Math.max(...rows.map((r) => r.close))
  const X = (i) => (i / (rows.length - 1)) * 1000
  const Y = (v) => 290 - ((v - lo) / (hi - lo)) * 270
  const d = rows.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(r.close).toFixed(1)}`).join('')
  const titik = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.n >= 3 && Math.abs(r.skor_semua) >= 0.5)
  return `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="s-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--copper);stop-opacity:.2"/><stop offset="1" style="stop-color:var(--copper);stop-opacity:0"/></linearGradient></defs>
      <path d="${d}L1000,300L0,300Z" fill="url(#s-grad)"/>
      <path class="s-line" d="${d}" vector-effect="non-scaling-stroke"/>
    </svg>${titik.map(({ r, i }) => `<i class="s-dot" style="left:${(X(i) / 10).toFixed(2)}%;top:${(Y(r.close) / 3).toFixed(2)}%;background:${SENT_WARNA[r.skor_semua > 0 ? 'positif' : 'negatif']}"></i>`).join('')}`
}

function kepala(eyebrow, judul, lead) {
  return `<header class="s-head"><p class="s-eyebrow">${eyebrow}</p><h2 class="s-title">${judul}</h2>${lead ? `<p class="s-lead">${lead}</p>` : ''}</header>`
}

/** Daftar slide. Setiap slide: judul (untuk penghitung dan pembaca layar), html, catatan pembicara, init opsional. */
function buatSlide(S) {
  const r = S.ringkasan, e = S.eksperimen, s = S.saham, al = S.alur
  const sudah = Object.keys(r.sumber_label).some((x) => x.includes('diperiksa manusia'))
  const sen = e.sentimen, asp = e.aspek
  const b1 = sen.urutan[0], b2 = sen.urutan[1]
  const m1 = sen.metode[b1], m2 = sen.metode[b2]
  const mc = sen.mcnemar_terbaik_vs_kedua, mca = asp.mcnemar_terbaik_vs_kedua
  const a1 = asp.urutan[0], a2 = asp.urutan[1]
  const total = SENT.reduce((x, k) => x + r.sentimen[k], 0)
  const roberta = Object.keys(sen.metode).find((n) => n.startsWith('RoBERTa'))
  const netralRoberta = roberta ? sen.metode[roberta].confusion.reduce((x, row) => x + row[1], 0) : null
  const k = s.korelasi_harian, ka = s.korelasi_harian_abnormal, mp = s.model_pasar
  const T = 'return_hari_ini (t)', T1 = 'return_besok (t+1)'
  const grangerMin = Math.min(...[s.granger_mingguan, s.granger_mingguan_abnormal].flatMap((g) => Object.entries(g).filter(([n]) => n !== 'minggu').flatMap(([, v]) => [v.lag_1, v.lag_2])))
  const kahar = s.peristiwa_negatif_terbesar.find((x) => x.judul.includes('Kahar'))
  const mingguan = S.mingguan.filter((x) => x.close)

  const pos = (v) => `${(v * 100).toFixed(2)}%`
  const dotChart = `<div class="s-dots" role="img" aria-label="Macro-F1 sentimen: ${sen.urutan.map((n) => `${namaPendek(n)} ${f3(sen.metode[n].macro_f1)}`).join(', ')}">
    ${sen.urutan.map((n) => {
      const m = sen.metode[n]
      return `<div class="s-dot-row${n === b1 ? ' on' : ''}"><span class="s-dot-name">${esc(namaPendek(n))}</span>
        <span class="s-track"><i class="s-ci" style="left:${pos(m.ci95_macro_f1[0])};width:${pos(m.ci95_macro_f1[1] - m.ci95_macro_f1[0])}"></i><b class="s-pt" style="left:${pos(m.macro_f1)}"></b></span>
        <span class="s-dot-val">${f3(m.macro_f1)}</span></div>`
    }).join('')}
    <div class="s-dot-row s-axis"><span></span><span class="s-track">${[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => `<em style="left:${pos(t)}">${fmt(t, 1)}</em>`).join('')}</span><span></span></div>
  </div>`

  const aspekRows = [...S.aspek].sort((x, y) => SENT.reduce((a, k2) => a + y[k2], 0) - SENT.reduce((a, k2) => a + x[k2], 0))
  const urutBar = ['negatif', 'netral', 'positif']
  const barAspek = `<div class="s-bars">${aspekRows.map((a) => {
    const t = urutBar.reduce((x, k2) => x + a[k2], 0)
    return `<div class="s-bar-row"><span class="s-bar-name">${esc(a.aspek)}</span><span class="s-bar" role="img" aria-label="${esc(a.aspek)}: ${urutBar.map((k2) => `${k2} ${Math.round(a[k2] / t * 100)}%`).join(', ')}">${urutBar.filter((k2) => a[k2] > 0).map((k2) => {
      const w = a[k2] / t * 100
      return `<i class="seg-${k2}" style="width:${w.toFixed(2)}%">${w >= 10 ? Math.round(w) + '%' : ''}</i>`
    }).join('')}</span><span class="s-bar-n">n = ${fmt(t)}</span></div>`
  }).join('')}</div>`
  const kunci = `<ul class="s-key">${urutBar.map((k2) => `<li><i style="background:${SENT_WARNA[k2]}"></i>${k2}</li>`).join('')}</ul>`

  return [
    {
      judul: 'Judul',
      html: `<div class="s-cover">
          <p class="s-eyebrow">UAS Natural Language Processing · S-2 Teknik Informatika UNPAM</p>
          <h1 class="s-hero">Analisis sentimen berita <span class="grad">AMMAN</span></h1>
          <p class="s-lead">${fmt(r.judul)} judul berita, ${sen.urutan.length} metode klasifikasi, dan hubungannya dengan saham AMMN</p>
          <p class="s-small">MUHAMMAD AL FARISY (251012000019) · ${bulanTahun(r.sampai)}</p>
        </div>
        <div class="s-harga">${hargaHtml(mingguan)}</div>`,
      catatan: `Selamat pagi. Saya mempresentasikan analisis sentimen dan aspek judul berita PT Amman Mineral Internasional, lalu hubungannya dengan saham AMMN. Garis di bawah adalah harga penutupan mingguan AMMN sejak IPO; titik biru dan merah menandai minggu yang beritanya jelas positif atau negatif.`,
    },
    {
      judul: 'Latar belakang',
      html: `${kepala('Latar belakang', 'Pemberitaan AMMAN sejak IPO', 'AMMAN mengoperasikan Batu Hijau, tambang tembaga dan emas terbesar kedua di Indonesia, dan diberitakan hampir setiap hari sejak melantai di bursa pada Juli 2023.')}
        <ol class="s-cards s-cards--3">
          <li><b>Metode terbaik</b><span>Perbandingan lexicon-based, machine learning klasik, model pra-latih tanpa fine-tuning, dan transformer yang di-fine-tune.</span></li>
          <li><b>Aspek berita</b><span>Ketepatan model mengenali topik berita: keuangan, smelter, regulasi, lingkungan, dan K3.</span></li>
          <li><b>Sentimen dan saham</b><span>Hubungan sentimen berita dengan return saham AMMN, termasuk return hari berikutnya.</span></li>
        </ol>`,
      catatan: `Beritanya beragam: laba, izin ekspor, smelter berhenti, keluar dari MSCI, sampai kasus hukum komisaris. Membaca semua judul secara manual tidak praktis. Ada tiga pertanyaan penelitian: metode terbaik untuk sentimen, ketepatan mengenali aspek, dan hubungan sentimen dengan saham.`,
    },
    {
      judul: 'Data',
      html: `${kepala('Data', `${fmt(r.judul)} judul dari ${fmt(r.media)} media`, `Google News, ${bulanTahun(r.dari)} sampai ${bulanTahun(r.sampai)}. Judul kembar digabung, data uji dipisah per peristiwa.`)}
        <div class="s-stats">
          <div><b>${fmt(r.judul)}</b><span>judul berlabel</span></div>
          <div><b>${fmt(r.media)}</b><span>media daring</span></div>
          <div><b>${fmt(r.peristiwa)}</b><span>peristiwa unik setelah deduplikasi</span></div>
          <div><b>${fmt(e.data.uji)}</b><span>judul uji (${fmt(e.data.latih)} judul latih)</span></div>
        </div>
        <div class="s-split-wrap"><p class="s-small">Sebaran sentimen, dinilai dari sudut pandang perusahaan</p>
          <div class="s-split">${['positif', 'netral', 'negatif'].map((k2) => `<i class="seg-${k2}" style="width:${(r.sentimen[k2] / total * 100).toFixed(2)}%">${k2} ${fmt(r.sentimen[k2])} (${Math.round(r.sentimen[k2] / total * 100)}%)</i>`).join('')}</div></div>`,
      catatan: `Judul dikumpulkan per bulan dengan empat kata kunci supaya tidak terpotong batas 100 hasil. Judul near-duplicate dari banyak media dikelompokkan menjadi ${fmt(r.peristiwa)} peristiwa. Data uji dipisah per peristiwa untuk mencegah data leakage. Hampir separuh judul berpolaritas positif.`,
    },
    {
      judul: 'Alur penelitian',
      html: `${kepala('Metodologi', 'Tujuh langkah penelitian')}
        <ol class="s-steps">
          <li><b>Pengumpulan</b><em>${fmt(al.mentah)} judul</em><span>Google News RSS, 4 kueri, per bulan</span><code>kumpul_berita.py</code></li>
          <li><b>Pra-pemrosesan</b><em>${fmt(al.bersih)} judul</em><span>Penyaringan relevansi (−${fmt(al.tidak_relevan + al.terlalu_pendek)}), ${fmt(al.bersih_peristiwa)} peristiwa near-duplicate</span><code>bersihkan.py</code></li>
          <li><b>Anotasi</b><em>${fmt(al.berlabel)} judul</em><span>Sentimen dan 7 aspek sesuai pedoman; −${fmt(al.dibuang_anotasi)} tidak relevan</span><code>gabung_label.py</code></li>
          <li><b>Pembagian</b><em>${fmt(al.latih)} / ${fmt(al.uji)}</em><span>Group split per peristiwa, stratifikasi sentimen, seed 42</span><code>gabung_label.py</code></li>
          <li><b>Pelatihan</b><em>${sen.urutan.length} + ${asp.urutan.length} metode</em><span>Sentimen dan aspek, dari lexicon sampai IndoBERT</span><code>eksperimen.py</code></li>
          <li><b>Evaluasi</b><em>n = ${fmt(e.data.uji)}</em><span>Macro-F1, CI 95% bootstrap, McNemar, CV 5-fold</span><code>eksperimen.py</code></li>
          <li><b>Analisis saham</b><em>${fmt(al.hari_bursa)} hari bursa</em><span>Spearman, Granger, event study, model pasar</span><code>analisis_saham.py</code></li>
        </ol>
        <p class="s-note">Anotasi awal dibantu large language model (LLM). ${sudah ? 'Label data uji sudah divalidasi manual satu per satu.' : 'Label data uji belum divalidasi manual.'} Seluruh metrik dihitung pada data uji hold-out.</p>`,
      catatan: `Dari ${fmt(al.mentah)} judul mentah, ${fmt(al.tidak_relevan + al.terlalu_pendek)} dibuang pada penyaringan relevansi dan ${fmt(al.dibuang_anotasi)} saat anotasi, sehingga tersisa ${fmt(al.berlabel)} judul dalam ${fmt(al.berlabel_peristiwa)} peristiwa. Semua langkah adalah skrip di folder penelitian, jadi bisa dijalankan ulang. Catatan penting: anotasi awal dibuat dengan bantuan large language model, dan label data uji ${sudah ? 'sudah' : 'belum'} divalidasi manual. Seluruh metrik dihitung pada data uji hold-out.`,
    },
    {
      judul: 'Metode',
      html: `${kepala('Metode', `${sen.urutan.length} metode klasifikasi sentimen`)}
        <table class="s-table"><thead><tr><th>Metode</th><th>Pendekatan</th><th>Dilatih pada data AMMAN</th></tr></thead>
        <tbody>${Object.keys(CARA).filter((n) => sen.metode[n]).map((n) => `<tr${n === b1 ? ' class="on"' : ''}><td>${esc(namaPendek(n))}</td><td>${CARA[n][0]}</td><td>${CARA[n][1]}</td></tr>`).join('')}</tbody></table>`,
      catatan: `Lima metode dibandingkan dari yang paling sederhana. Lexicon InSet menjumlahkan bobot polaritas kata. Fitur TF-IDF dan sentence embedding diklasifikasi dengan regresi logistik. RoBERTa pra-latih dilatih pada ulasan produk dan dipakai tanpa fine-tuning. IndoBERT di-fine-tune dengan judul AMMAN memakai tiga seed berbeda.`,
    },
    {
      judul: 'Hasil sentimen',
      html: `${kepala('Eksperimen 1 · Sentimen', `${esc(namaPendek(b1))} terbaik: <span class="nw">macro-F1 ${f3(m1.macro_f1)}</span>`)}
        ${dotChart}
        <p class="s-note">Garis = interval kepercayaan 95% (bootstrap) pada ${fmt(e.data.uji)} judul uji. Uji McNemar: ${mc.hanya_a_benar} judul hanya benar pada ${esc(namaPendek(mc.a))}, ${mc.hanya_b_benar} judul hanya benar pada ${esc(namaPendek(mc.b))}, ${pTxt(mc.p)}${mc.p < 0.05 ? ', selisihnya signifikan' : ', selisihnya tidak signifikan'}. Selisih terbesar ada di kelas negatif (F1 ${fmt(m1.f1_per_kelas.negatif, 3)} dan ${fmt(m2.f1_per_kelas.negatif, 3)}).</p>`,
      catatan: `${namaPendek(b1)} mendapat macro-F1 ${f3(m1.macro_f1)}${m1.macro_f1_per_seed ? `, dengan tiga seed ${m1.macro_f1_per_seed.map(f3).join(', ')}` : ''}. Uji McNemar: ${mc.hanya_a_benar} judul hanya benar oleh ${namaPendek(mc.a)} dan ${mc.hanya_b_benar} hanya benar oleh ${namaPendek(mc.b)}, ${pTxt(mc.p)}. Dua metode terbawah dibahas di slide berikut.`,
    },
    {
      judul: 'Pergeseran domain',
      html: `${kepala('Pergeseran domain (domain shift)', 'Lexicon umum tidak mengenali istilah pasar modal')}
        <ul class="s-cards s-cards--3 s-cards--plain">
          <li><b>“Borong saham saat harga turun”</b><span>Lexicon memberi bobot negatif pada “turun”, padahal polaritas judul ini positif: direksi membeli saham.</span></li>
          <li><b>“Lepas saham”</b><span>Tidak memuat kata negatif, tetapi pemegang saham utama menjual sahamnya, sehingga polaritasnya negatif.</span></li>
          <li><b>“ARB”, “didepak MSCI”</b><span>Kosakata spesifik domain bursa yang tidak terdapat dalam lexicon sentimen umum.</span></li>
        </ul>
        ${netralRoberta != null ? `<div class="s-big"><b>${fmt(netralRoberta)} / ${fmt(e.data.uji)}</b><span>judul uji diprediksi netral oleh RoBERTa pra-latih (korpus ulasan produk). Macro-F1-nya ${f3(sen.metode[roberta].macro_f1)}; lexicon InSet ${f3(sen.metode['Lexicon InSet']?.macro_f1 ?? NaN)}.</span></div>` : ''}`,
      catatan: `Lexicon umum tidak menangkap konteks pasar modal. Model pra-latih dilatih pada ulasan produk, sehingga hampir semua judul berita diprediksi netral. Ini menunjukkan domain shift: model sentimen perlu di-fine-tune dengan data domainnya sendiri.`,
    },
    {
      judul: 'Hasil aspek',
      html: `${kepala('Eksperimen 2 · Aspek', 'Hasil klasifikasi aspek')}
        <div class="s-two">
          <div class="s-col">
            <div class="s-big on"><b>${f3(asp.metode[a1].macro_f1)}</b><span>macro-F1 aspek, ${esc(namaPendek(a1))}</span></div>
            <div class="s-big"><b>${f3(asp.metode[a2].macro_f1)}</b><span>${esc(namaPendek(a2))}. Uji McNemar ${pTxt(mca.p)}${mca.p >= 0.05 ? ': tidak berbeda signifikan' : ''}</span></div>
          </div>
          <div class="s-col s-col--wide"><p class="s-small">Sentimen per aspek, ${fmt(r.judul)} judul</p>${kunci}${barAspek}</div>
        </div>`,
      catatan: `Untuk aspek, ${namaPendek(a1)} ${f3(asp.metode[a1].macro_f1)} dan ${namaPendek(a2)} ${f3(asp.metode[a2].macro_f1)}${mca.p >= 0.05 ? ', tidak berbeda signifikan' : ''}. Aspek dikenali dari fitur leksikal yang eksplisit seperti smelter, ekspor, atau laba. Keuangan & Saham adalah aspek terbesar dengan frekuensi sentimen negatif tertinggi. Kelas K3 & Insiden sangat sedikit, sehingga estimasi F1-nya memiliki varians tinggi.`,
    },
    {
      judul: 'Sentimen dan saham',
      html: `${kepala('Eksperimen 3 · Sentimen dan saham', 'Sentimen mengikuti harga pada hari yang sama')}
        <div class="s-stats s-stats--3">
          <div><b>${f3(k.label_semua[T].rho)}</b><span>korelasi sentimen semua berita dengan return hari yang sama (${pTxt(k.label_semua[T].p)})</span></div>
          <div><b>${f3(k.label_non_pasar[T].rho)}</b><span>korelasi yang sama setelah judul berita pasar dikeluarkan (${pTxt(k.label_non_pasar[T].p)})</span></div>
          <div class="quiet"><b>${f3(k.label_semua[T1].rho)}</b><span>korelasi dengan return hari berikutnya: sentimen tidak meramal harga</span></div>
        </div>
        <p class="s-note">Judul seperti “Saham AMMN melonjak 7,97%” ditulis karena harga sudah bergerak. Setelah gerak IHSG dikeluarkan (β = ${fmt(mp.beta, 2)}, R² = ${fmt(mp.r2, 2)}), hasilnya sama: ${f3(ka.label_semua[T].rho)} untuk semua berita, ${f3(ka.label_non_pasar[T].rho)} untuk non-pasar. Uji Granger mingguan tidak signifikan ke dua arah (p terkecil ${fmt(grangerMin, 3)}).</p>
        ${kahar ? `<div class="s-big"><b>${fmt(kahar.r_t, 2)}%</b><span>Return pada hari penghentian smelter karena keadaan kahar (${tglPanjang(kahar.hari)}). Setelah dikoreksi IHSG: ${fmt(kahar.ar_t, 2)}%.</span></div>` : ''}
        <p class="s-small">Korelasi Spearman, ${fmt(s.hari_bursa)} hari bursa. Bukan rekomendasi investasi.</p>`,
      catatan: `Indeks sentimen harian berkorelasi lemah dengan return hari yang sama. Setelah judul berita pasar dikeluarkan, korelasinya hilang, artinya beritanya melaporkan gerak harga. Semua uji diulang dengan return abnormal terhadap IHSG dan kesimpulannya tidak berubah.${kahar ? ` Satu pengecualian yang terlihat: smelter berhenti karena keadaan kahar, saham turun ${fmt(Math.abs(kahar.r_t), 2)}% di hari itu, atau ${fmt(Math.abs(kahar.ar_t), 2)}% setelah gerak IHSG dikeluarkan.` : ''}`,
    },
    {
      judul: 'Coba langsung',
      html: `${kepala('Implementasi', 'Demo model di browser', 'Inferensi TF-IDF + Logistic Regression di sisi klien: bobot model diekspor ke JavaScript, tanpa pengiriman teks ke server.')}
        <div class="s-demo">
          <div class="s-demo-in">
            <label class="s-small" for="s-teks">Judul berita</label>
            <div class="s-demo-row"><input id="s-teks" type="text" value="Direktur Amman borong 2 juta saham AMMN saat harga turun" autocomplete="off"><button class="btn" id="s-run" type="button" disabled>Memuat…</button></div>
            <div class="s-demo-ex">${['Laba Amman Mineral melonjak 200 persen berkat produksi emas', 'Saham AMMN ambles hingga ARB setelah didepak dari indeks MSCI', 'Warga lingkar tambang protes soal pembebasan lahan'].map((c) => `<button type="button">${esc(c)}</button>`).join('')}</div>
          </div>
          <div class="s-demo-out" id="s-hasil" aria-live="polite"></div>
        </div>`,
      init: (root) => {
        const inp = root.querySelector('#s-teks'), btn = root.querySelector('#s-run'), out = root.querySelector('#s-hasil')
        let model
        const run = () => {
          const t = inp.value.trim()
          if (!t || !model) return
          const sv = model.predict(t, 'sentimen'), av = model.predict(t, 'aspek')
          const words = sv.words.filter((w) => w.w > 0).slice(0, 4)
          out.innerHTML = `<div><p class="s-eyebrow">Sentimen</p><p class="s-verdict">${chip(sv.label)}</p>${probBars(sv.probs, (l) => SENT_WARNA[l])}
              ${words.length ? `<p class="s-small">Kata pendorong: ${words.map((w) => `<code>${esc(w.term)}</code>`).join(' ')}</p>` : ''}</div>
            <div><p class="s-eyebrow">Aspek</p><p class="s-verdict s-verdict--aspek">${esc(av.label)}</p>${probBars(av.probs.slice(0, 3), () => 'var(--ink-2)')}</div>`
        }
        btn.addEventListener('click', run)
        inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); run() } })
        root.querySelectorAll('.s-demo-ex button').forEach((b) => b.addEventListener('click', () => { inp.value = b.textContent; run() }))
        muatModel().then((m) => { model = m; btn.disabled = false; btn.textContent = 'Klasifikasi'; run() })
          .catch(() => { btn.textContent = 'Model gagal dimuat' })
      },
      catatan: `Ini model yang sama dengan halaman Uji Model. Contohnya, judul tentang direktur yang memborong saham saat harga turun diprediksi positif, sedangkan lexicon umum mengklasifikasikannya negatif. IndoBERT tidak dipakai di browser karena ukurannya sekitar 500 MB. Silakan ketik judul lain kalau penguji ingin mencoba.`,
    },
    {
      judul: 'Kesimpulan',
      html: `${kepala('Kesimpulan', 'Model perlu dilatih dengan data domainnya')}
        <ol class="s-concl">
          <li><div><b>Sentimen.</b> ${esc(namaPendek(b1))} terbaik (${f3(m1.macro_f1)})${mc.p < 0.05 ? `, signifikan lebih tinggi dari ${esc(namaPendek(b2))} (${f3(m2.macro_f1)})` : ''}. Lexicon umum dan model pra-latih dari domain lain gagal akibat domain shift.</div></li>
          <li><div><b>Aspek.</b> ${esc(namaPendek(a1))} (${f3(asp.metode[a1].macro_f1)}) dan ${esc(namaPendek(a2))} (${f3(asp.metode[a2].macro_f1)})${mca.p >= 0.05 ? ' tidak berbeda signifikan, sehingga model yang lebih ringan cukup untuk deployment web' : ''}.</div></li>
          <li><div><b>Saham.</b> Indeks sentimen berkorelasi dengan return hari yang sama akibat kausalitas terbalik, dan tidak memiliki daya prediksi terhadap return t+1, termasuk pada return abnormal.</div></li>
        </ol>`,
      catatan: `Tiga kesimpulan sesuai tiga rumusan masalah. Pesan utamanya: untuk berita keuangan, model perlu dilatih dengan data domainnya sendiri.`,
    },
    {
      judul: 'Keterbatasan',
      html: `${kepala('Penutup', 'Keterbatasan penelitian')}
        <div class="s-two s-two--even">
          <div class="s-panel"><h3>Keterbatasan</h3><ul>
            <li>Anotasi awal dibantu LLM${sudah ? '' : '; label uji belum divalidasi manual'}</li>
            <li>Ukuran data uji kecil (n = ${fmt(e.data.uji)}); kelas K3 &amp; Insiden n = ${fmt(e.data.aspek_uji?.['K3 & Insiden'] ?? 0)}</li>
            <li>Unit analisis hanya judul, tanpa isi artikel</li>
            <li>Belum mengontrol harga tembaga dan emas (omitted variable)</li></ul></div>
          <div class="s-panel"><h3>Langkah lanjut</h3><ul>
            <li>Dua anotator manusia dan uji reliabilitas Cohen’s kappa</li>
            <li>Klasifikasi teks lengkap artikel</li>
            <li>Faktor harga komoditas dalam model multifaktor</li>
            <li>Kompresi IndoBERT (distilasi atau kuantisasi) untuk inferensi di browser</li></ul></div>
        </div>
        <p class="s-thanks">Terima kasih. Website, kode, dan data dapat dicoba langsung.</p>`,
      catatan: `Keterbatasan utama adalah anotasi yang dibantu large language model dan ukuran data uji yang kecil. Faktor pasar (IHSG) sudah dikontrol, tetapi harga tembaga dan emas belum. Terima kasih, saya persilakan pertanyaan.`,
    },
  ]
}

/**
 * Buka presentasi di dalam `main`. Mengembalikan fungsi penutup yang melepas semua pendengar,
 * dipanggil router sebelum halaman lain dibuka.
 */
export function bukaPresentasi(main, S, nomor = 1) {
  const slides = buatSlide(S)
  const N = slides.length
  let i = Math.min(N, Math.max(1, nomor)) - 1
  document.body.classList.add('presenting')
  main.innerHTML = `<div class="deck" role="region" aria-roledescription="presentasi" aria-label="Presentasi hasil penelitian">
    <div class="deck-stage"><div class="deck-box"><section class="slide" id="slide" aria-live="polite"></section></div></div>
    <aside class="deck-notes" id="catatan" hidden></aside>
    <div class="deck-bar">
      <a class="deck-btn" href="#beranda" title="Keluar (Esc)">← Keluar</a>
      <div class="deck-prog" aria-hidden="true"><i></i></div>
      <span class="deck-no" id="nomor"></span>
      <button class="deck-btn" type="button" data-aksi="catatan" aria-pressed="false" title="Catatan pembicara (N)">Catatan</button>
      <button class="deck-btn" type="button" data-aksi="layar" title="Layar penuh (F)">Layar penuh</button>
      <button class="deck-btn deck-btn--nav" type="button" data-aksi="mundur" aria-label="Slide sebelumnya">‹</button>
      <button class="deck-btn deck-btn--nav" type="button" data-aksi="maju" aria-label="Slide berikutnya">›</button>
    </div>
  </div>`
  const el = main.querySelector('#slide'), notes = main.querySelector('#catatan')
  const no = main.querySelector('#nomor'), prog = main.querySelector('.deck-prog i')
  const btnNotes = main.querySelector('[data-aksi="catatan"]')

  const tampil = () => {
    const sl = slides[i]
    el.className = `slide slide--${i === 0 ? 'cover' : 'isi'}`
    el.setAttribute('aria-label', `Slide ${i + 1} dari ${N}: ${sl.judul}`)
    el.innerHTML = sl.html
    sl.init?.(el)
    notes.textContent = sl.catatan
    no.textContent = `${i + 1} / ${N}`
    prog.style.width = `${((i + 1) / N) * 100}%`
    main.querySelector('[data-aksi="mundur"]').disabled = i === 0
    main.querySelector('[data-aksi="maju"]').disabled = i === N - 1
    history.replaceState(null, '', `#presentasi/${i + 1}`)
  }
  const ke = (n) => { const j = Math.min(N - 1, Math.max(0, n)); if (j !== i) { i = j; tampil() } }
  const layar = () => document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.()
  const catatan = () => { notes.hidden = !notes.hidden; btnNotes.setAttribute('aria-pressed', String(!notes.hidden)) }

  const onKey = (ev) => {
    if (ev.target.closest?.('input, textarea, select') || ev.ctrlKey || ev.metaKey || ev.altKey) return
    const tombol = ev.target.closest?.('button, a')
    const map = {
      ArrowRight: () => ke(i + 1), PageDown: () => ke(i + 1), ArrowLeft: () => ke(i - 1), PageUp: () => ke(i - 1),
      Home: () => ke(0), End: () => ke(N - 1), f: layar, F: layar, n: catatan, N: catatan,
      Escape: () => { if (!document.fullscreenElement) location.hash = '#beranda' },
    }
    if (ev.key === ' ' && !tombol) { ev.preventDefault(); ke(i + (ev.shiftKey ? -1 : 1)); return }
    if (map[ev.key]) { ev.preventDefault(); map[ev.key]() }
  }
  const onClick = (ev) => {
    const a = ev.target.closest('[data-aksi]')?.dataset.aksi
    if (a === 'maju') ke(i + 1)
    else if (a === 'mundur') ke(i - 1)
    else if (a === 'layar') layar()
    else if (a === 'catatan') catatan()
  }
  let x0 = null
  const stage = main.querySelector('.deck-stage')
  const onDown = (ev) => { if (ev.pointerType !== 'mouse' && !ev.target.closest('input, button')) x0 = ev.clientX }
  const onUp = (ev) => { if (x0 == null) return; const dx = ev.clientX - x0; x0 = null; if (Math.abs(dx) > 50) ke(i + (dx < 0 ? 1 : -1)) }

  document.addEventListener('keydown', onKey)
  main.addEventListener('click', onClick)
  stage.addEventListener('pointerdown', onDown)
  stage.addEventListener('pointerup', onUp)
  tampil()

  return () => {
    document.removeEventListener('keydown', onKey)
    document.body.classList.remove('presenting')
    if (document.fullscreenElement) document.exitFullscreen?.()
  }
}
