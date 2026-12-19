# Sentimen Berita PT Amman Mineral Internasional Tbk (AMMN)

UAS Natural Language Processing · MUHAMMAD AL FARISY (251012000019) · S-2 Magister Teknik Informatika, Universitas Pamulang

Proyek ini membaca 1.265 judul berita tentang AMMAN (Januari 2023 sampai Desember 2026), memberi tiap judul label sentimen dan aspek, mengadu beberapa metode NLP untuk menebak label itu, lalu mencocokkan hasilnya dengan return saham AMMN di Bursa Efek Indonesia.

## Rumusan masalah

1. Metode NLP mana yang paling jitu mengklasifikasi sentimen judul berita AMMAN?
2. Seberapa jauh aspek berita bisa dikenali otomatis, dan bagaimana sentimen tiap aspek?
3. Apakah sentimen berita berhubungan dengan, atau bisa meramal, return saham AMMN?

## Menjalankan situsnya

Tidak ada proses build. Cukup jalankan server statis dari folder ini:

```
python -m http.server 8000
```

lalu buka http://localhost:8000. Membuka `index.html` langsung lewat `file://` tidak bisa, sebab datanya diambil dengan `fetch`.

Menu **Presentasi** (`#presentasi`) membuka 12 slide layar penuh yang angkanya dibaca dari data yang sama. Kendalinya: panah kiri/kanan atau spasi untuk pindah slide, `F` untuk layar penuh, `N` untuk catatan pembicara, dan `Esc` untuk kembali ke situs. Slide ke-10 menjalankan model langsung, jadi judul baru bisa dicoba di depan penguji.

## Menjalankan penelitiannya

Skripnya dijalankan berurutan:

| Langkah | Perintah | Hasil |
|---|---|---|
| Kumpulkan judul berita | `python penelitian/kumpul_berita.py` | `data/berita_mentah.csv` |
| Ambil harga saham AMMN dan IHSG | `python penelitian/kumpul_saham.py` | `data/saham_ammn.csv`, `data/ihsg.csv` |
| Bersihkan dan kelompokkan judul kembar | `python penelitian/bersihkan.py` | `data/berita.csv` |
| Gabungkan label, bagi latih dan uji | `python penelitian/gabung_label.py` | `data/berita_label.csv`, `data/periksa_data_uji.xlsx` |
| Tambahkan jam terbit (WIB) | `python penelitian/tambah_waktu.py` | kolom `waktu_wib` |
| Eksperimen 1 dan 2 | `python penelitian/eksperimen.py` | `hasil/hasil_eksperimen.json`, `hasil/prediksi_cv.csv` |
| Eksperimen 3 | `python penelitian/analisis_saham.py` | `hasil/hasil_saham.json`, `hasil/indeks_harian.csv` |
| Data dan model untuk situs | `python penelitian/ekspor_web.py` | `aset/situs.json`, `aset/model.json` |

Notebook `penelitian/AMMAN_Sentimen_Colab.ipynb` menjalankan eksperimen lengkap termasuk IndoBERT di GPU, dan notebook itu sendiri dibuat oleh `penelitian/buat_notebook.py`.

Kalau jaringannya lambat, jalankan `python penelitian/eksperimen.py --lokal` supaya hanya model yang sudah ada di komputer yang dipakai. Model besarnya bisa diunduh lebih dulu lewat `sh model_lokal/unduh.sh`.

## Pelabelan

Pedomannya ada di `penelitian/pedoman_label.md`, dan label awal tiap judul di `penelitian/label_awal/` dengan format `id sentimen aspek`. Label awal itu dibuat dengan bantuan model bahasa besar. Seluruh 318 label data uji sudah divalidasi manual lewat `data/periksa_data_uji.xlsx` (0 koreksi) dan digabung dengan `gabung_label.py --uji-diperiksa`. Label data latih (947 judul) belum divalidasi manual.

Situs menampilkan status pemeriksaan ini apa adanya: selama `aset/situs.json` masih menandai label sebagai usulan mesin, halaman Beranda, Data, dan Metode menyebutkan bahwa pemeriksaan belum rampung.

## Isi folder

| Folder | Isi |
|---|---|
| `index.html`, `css/`, `js/`, `aset/` | Situs |
| `data/` | Judul berita, label, harga saham, lexicon InSet |
| `penelitian/` | Skrip, pedoman label, notebook |
| `hasil/` | Hasil eksperimen |

## Catatan

Judul berita milik medianya masing-masing dan dikumpulkan lewat Google News, harga saham dari Yahoo Finance. Proyek ini tidak berafiliasi dengan PT Amman Mineral Internasional Tbk dan bukan rekomendasi investasi.
