// Hasil pengujian langsung di Chrome dengan model yang sama seperti di website: [pengujian, model asli, versi website]
export const SITE = [
  ['Klasifikasi, akurasi (24 berita)', '95,8%', '95,8%'],
  ['Istilah tambang tepat (27 istilah)', '81,5%', '81,5%'],
  ['Jawaban laporan PDF benar (16 soal)', '62,5%', '50,0%'],
  ['Halaman sumber benar (16 soal)', '87,5%', '81,3%'],
  ['Ringkasan, ROUGE-L (12 berita)', '0,455', '0,424'],
  ['Jawaban berita contoh benar (24 soal)', 'Tidak diuji', '91,7%'],
  ['Soal tanpa jawaban yang ditolak (8 soal)', 'Tidak diuji', '100%'],
]
export const SITE_NOTE = 'Jawaban laporan PDF yang benar turun dari 10 menjadi 8 dari 16 soal. Kemungkinan karena modelnya dikecilkan, tetapi penyebabnya belum diuji terpisah. Sebagai gantinya, dokumen tidak perlu dikirim ke server.'
