// Isi analisis di halaman Hasil Uji. Skor berasal dari hasil/hasil_eksperimen.json dan keluaran notebook.

export const CATEGORIES = ['Produksi', 'K3', 'Harga & Pasar', 'Regulasi', 'Lingkungan-Sosial', 'Korporasi']
// F1 tiap kategori, urutannya sama dengan CATEGORIES.
export const F1 = [
  ['Embedding + LogReg', [0.86, 1, 0.89, 1, 1, 1]],
  ['TF-IDF + LogReg', [1, 0.86, 1, 1, 0.86, 0.8]],
  ['IndoBERT fine-tune', [1, 0.86, 0.86, 1, 0.86, 0.73]],
  ['Zero-shot mDeBERTa', [0.57, 0.89, 0.89, 0.86, 0, 0.4]],
]
// Baris: kategori sebenarnya. Kolom: tebakan Embedding + LogReg.
export const CONFUSION = [
  [3, 0, 1, 0, 0, 0],
  [0, 4, 0, 0, 0, 0],
  [0, 0, 4, 0, 0, 0],
  [0, 0, 0, 4, 0, 0],
  [0, 0, 0, 0, 4, 0],
  [0, 0, 0, 0, 0, 4],
]
export const SUMMARY_SAMPLE = [
  ['Acuan', 'Produksi konsentrat PT Tambang Seruni Raya pada semester pertama naik 18 persen menjadi 214.000 ton berkat bijih berkadar tinggi, dengan recovery rate emas 82 persen.'],
  ['bert2bert', 'pt tambang seruni raya mencatat produksi konsentrat tembaga - emas sebesar 214. 000 ton kering sepanjang semester pertama, naik 18 persen dibandingkan periode yang sama tahun lalu.'],
  ['t5-base', 'PT Tambang Seruni Raya mencatat produksi konsentrat tembaga- emas sebesar 214. 000 ton kering sepanjang semester pertama, naik 18 persen dibandingkan periode yang sama tahun lalu. Kenaikan ditopang oleh masuknya bijih berkadar tinggi dari fase penambangan baru di lubang utara.'],
]
// Enam soal yang dinilai salah pada cara dengan pencarian: [soal, jawaban model, seharusnya, sebab]
export const QA_ERRORS = [
  ['Penjualan bersih', '3,237,686', 'US$3,238 juta', 'Sebenarnya benar. Angkanya diambil dari tabel yang ditulis dalam ribuan dolar, jadi tidak cocok dengan kunci jawaban.', true],
  ['Produksi emas (ons)', '580,713 dmt', '541,337 ons', 'Mengambil angka tetangga. Satu kalimat memuat produksi konsentrat dan emas sekaligus.'],
  ['Laba bersih', 'supportive metal prices.', 'US$880 juta', 'Halamannya benar, tetapi model mengambil potongan kalimat yang tidak memuat angka.'],
  ['Nilai buyback', '(48,429)', 'US$55 juta', 'Salah periode. Angka itu pembelian saham treasuri tahun sebelumnya di laporan arus kas.'],
  ['Kapasitas pembangkit', '900,000 dmt', '450 MW', 'Halamannya benar, tetapi yang terambil kapasitas smelter di halaman yang sama.'],
  ['Panduan produksi emas', 'October 30, 2026', '775,000 ons', 'Jawabannya hanya ada di dalam tabel, dan tabel belum dibaca sebagai tabel.'],
]
// [istilah, hasil terjemahan, seharusnya, sebab]
export const TERM_ERRORS = [
  ['tingkat perolehan', 'Recovery gold rate', 'recovery rate', 'Model menyisipkan kata gold di tengah istilah.'],
  ['tailing', 'drain pipe', 'tailings', 'Istilahnya hilang karena kalimatnya diubah model.'],
  ['kadar bijih', 'level of the ore', 'ore grade', 'Istilah Inggrisnya diterjemahkan ulang oleh model.'],
  ['alat berat', 'heavy-equipment', 'heavy equipment', 'Artinya benar, tetapi tanda hubung membuat penilaian otomatis gagal.'],
]
// [pengujian, hasil, rentang kepercayaan 95% (Wilson)]
export const RANGES = [
  ['Klasifikasi: embedding', '23 / 24', 95.8, 79.8, 99.3],
  ['Klasifikasi: TF-IDF', '22 / 24', 91.7, 74.2, 97.7],
  ['Tanya jawab: dengan pencarian', '10 / 16', 62.5, 38.6, 81.5],
  ['Tanya jawab: tanpa pencarian', '7 / 16', 43.8, 23.1, 66.8],
  ['Istilah: dengan glosarium', '22 / 27', 81.5, 63.3, 91.8],
  ['Istilah: tanpa glosarium', '10 / 27', 37.0, 21.5, 55.8],
]
export const ANSWERS = [
  ['RQ1 · Klasifikasi', 'Metode apa yang paling cocok saat data berlabel sangat sedikit?', 'Embedding multilingual + Logistic Regression mendapat Macro-F1 tertinggi (0,958) dengan empat contoh per kategori. Bedanya dengan TF-IDF hanya satu berita, jadi keduanya layak dipakai. Nilai tambah embedding adalah bisa lintas bahasa.'],
  ['RQ2 · Ringkasan', 'Seberapa baik model ringkasan umum untuk berita tambang?', 'bert2bert mendapat skor tertinggi, tetapi hampir sama dengan mengambil kalimat pertama (ROUGE-L 0,455 dan 0,446). Untuk berita pendek, cara sederhana sudah cukup.'],
  ['RQ3 · Tanya jawab', 'Apakah pencarian bagian relevan membuat jawaban lebih tepat?', 'Jawaban benar naik dari 7 menjadi 10 dari 16 soal, dan waktunya turun dari 48,7 menjadi 2,4 detik. Percepatannya jelas, sedangkan kenaikan ketepatannya masih perlu dibuktikan dengan soal yang lebih banyak.'],
  ['RQ4 · Glosarium', 'Apakah glosarium memperbaiki terjemahan istilah tambang?', 'Ya, untuk istilah yang ada di glosarium. Istilah tepat naik dari 10 menjadi 22 dari 27, dan tidak ada kalimat yang memburuk. Istilah di luar glosarium belum diuji.'],
  ['RQ5 · Sistem', 'Bagaimana menggabungkan semuanya menjadi sistem yang bisa dipakai?', 'Dengan chatbot yang memilih alat sesuai perintah. Semua modelnya berjalan di browser, jadi dokumen tidak dikirim ke server. Ketepatan router dan kegunaannya bagi pengguna belum diuji.'],
]
export const LIMITS = [
  'Data ujinya kecil dan beritanya dibuat khusus untuk penelitian. Nama perusahaan dan angkanya fiktif.',
  'Tanya jawab baru diuji pada satu laporan dari satu perusahaan.',
  'Tanya jawab hanya mengambil kalimat yang ada di dokumen, tidak menyimpulkan sendiri.',
  'Tabel keuangan di PDF belum dibaca sebagai tabel.',
  'Model versi website dikecilkan. Jawaban laporan PDF yang benar turun dari 62,5% menjadi 50% (16 soal).',
  'Ketepatan router memilih alat dan kegunaan chatbot bagi pengguna belum diuji.',
  'Radar risiko berdasarkan kata kunci, jadi bisa salah membaca konteks.',
]
export const NEXT = [
  'Mengganti berita sintetis dengan 200 lebih berita tambang asli, dilabeli minimal dua orang, lalu mengukur kesepakatan mereka.',
  'Menambah soal laporan PDF dari beberapa perusahaan, dan memeriksa jawabannya secara manual.',
  'Membaca tabel keuangan sebagai tabel, karena sebagian jawaban salah berasal dari sana.',
  'Menguji glosarium dengan istilah yang belum ada di daftar, dan menilai kelancaran kalimatnya.',
  'Menguji ketepatan router dengan 100 perintah bebas, dan meminta praktisi tambang menilai kegunaan chatbot.',
]
