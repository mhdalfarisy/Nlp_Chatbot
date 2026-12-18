# MineBrief ID: Chatbot Berita dan Laporan Tambang

UAS Natural Language Processing · Muhammad Al farisy · 251012000019
S-2 Magister Teknik Informatika, Universitas Pamulang

**Website:** https://mhdalfarisy.github.io/Nlp_Chatbot/

Chatbot untuk bertanya, meringkas, menerjemahkan, mengklasifikasi, dan memeriksa risiko dari berita atau laporan PDF tambang. Semua model berjalan di browser, jadi dokumen tidak dikirim ke server mana pun.

## Hasil penelitian

| Eksperimen | Skor tertinggi | Hasil |
|---|---|---|
| Klasifikasi 6 kategori | Embedding multilingual + Logistic Regression | Macro-F1 0,958 |
| Ringkasan | bert2bert | ROUGE-L 0,455 |
| Tanya jawab laporan PDF | XLM-RoBERTa QA dengan pencarian | 62,5% jawaban benar |
| Terjemahan istilah tambang | opus-mt dengan glosarium | 81,5% istilah tepat |

Data ujinya kecil (24 berita, 12 ringkasan, 16 soal, dan 27 istilah). Rentang kepercayaan, analisis kesalahan, dan kesimpulannya ada di halaman Hasil Uji.

## Halaman website

| Halaman | Isi |
|---|---|
| Home | Latar belakang, rumusan masalah, jurnal pendukung, temuan, tujuan, dan manfaat |
| Teori NLP | Token, embedding, Transformer, dan cara kerja tiap tugas, dengan contoh keluaran asli model |
| Data & Metode | Korpus uji, rancangan eksperimen, pengaturan model, dan rumus metrik |
| Chatbot | Tanya jawab, ringkasan, terjemahan, klasifikasi, radar risiko, dan angka kunci |
| Hasil Uji | Empat eksperimen, analisis kesalahan, kesimpulan, dan saran |
| Arsitektur | Alur satu pesan, percobaan router, dan daftar model |

Tombol **Presentasi** di kepala halaman (atau alamat `#presentasi`) membuka slide layar penuh (`js/presentasi.js`): 13 slide untuk presentasi 10 menit, lalu 40 slide cadangan untuk tanya jawab yang dibuka dari slide "Slide cadangan" atau menu di bawah. Angka di slide diambil dari halaman lain, jadi selalu sama dengan isi website. Tangkapan layar chatbot ada di `img/presentasi`. Kontrol: panah kiri dan kanan, spasi, Page Up dan Page Down (cocok untuk clicker), Home ke slide pertama, End ke "Terima kasih", F untuk layar penuh, Esc untuk keluar.

## Model di website

Model notebook dikecilkan: kosakata dipangkas ke bahasa Indonesia dan Inggris, lalu bobotnya disimpan dalam 8 bit. Perbandingannya dengan model asli ada di halaman Hasil Uji.

| Tugas | Model | Ukuran |
|---|---|---|
| Pencarian, klasifikasi, ringkasan | paraphrase-multilingual-MiniLM-L12-v2 | 36 MB |
| Tanya jawab | xlm-roberta-base-squad2 | 115 MB |
| Terjemahan | opus-mt-id-en dan opus-mt-en-id | 103 MB per arah |

## Isi repo

| Folder | Isi |
|---|---|
| `index.html`, `js/`, `css/` | Website (Vue 3, tanpa proses build) |
| `models/`, `data/` | Model ONNX dan 54 berita contoh |
| `vendor/` | Vue, Transformers.js, pdf.js, dan font |
| `penelitian/` | Notebook, kode Python, dan hasil eksperimen |

## Menjalankan di komputer sendiri

```
python -m http.server 8000
```

Buka http://localhost:8000. Setelah mengubah `js/` atau `css/`, jalankan `python perbarui_versi.py` sebelum commit.

## Catatan

Berita contoh dibuat khusus untuk penelitian. Nama perusahaan dan angkanya fiktif. Laporan AMMAN 9M 2026 yang dipakai untuk menguji tanya jawab tidak disertakan di sini, tetapi bisa diunduh dari https://www.amman.co.id/earnings-release. Proyek ini tidak berafiliasi dengan PT Amman Mineral Internasional Tbk.
