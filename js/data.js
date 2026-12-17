// Hasil eksperimen dari notebook MineBrief ID (hasil/hasil_eksperimen.json).

export const CLASSIFY = [
  { name: 'Embedding multilingual + LogReg', f1: 0.958, acc: 0.958, train: 24, sec: 24.2 },
  { name: 'TF-IDF + LogReg (baseline)', f1: 0.919, acc: 0.917, train: 24, sec: 0.7 },
  { name: 'IndoBERT fine-tune', f1: 0.883, acc: 0.875, train: 24, sec: 372.4 },
  { name: 'Zero-shot mDeBERTa-v3', f1: 0.601, acc: 0.667, train: 0, sec: 728.6 },
]
export const SUMMARY = [
  { name: 'bert2bert', r1: 0.554, r2: 0.378, rl: 0.455, sec: 5.41 },
  { name: 't5-base', r1: 0.523, r2: 0.318, rl: 0.452, sec: 9.43 },
  { name: 'Kalimat pertama (baseline)', r1: 0.506, r2: 0.337, rl: 0.446, sec: 0 },
]
export const QA = [
  { name: 'Dengan pencarian (3 potongan)', answer: 0.625, page: 0.875, sec: 2.37 },
  { name: 'Tanpa pencarian (seluruh dokumen)', answer: 0.438, page: 0.75, sec: 48.73 },
]
export const GLOSSARY_RESULT = [
  { name: 'Dengan glosarium', right: 22, total: 27 },
  { name: 'Tanpa glosarium', right: 10, total: 27 },
]
export const TRANSLATIONS = [
  ['Nisbah pengupasan turun dari 4,2 menjadi 3,1 pada triwulan kedua.', 'The peeling powder went down from 4.2 to 3.1 in the second quarter.', 'Stripping ratio down from 4.2 to 3.1 in the second quarter.'],
  ['Volume batuan penutup yang dipindahkan berkurang 22 persen.', 'The volume of the cover rock that was moved was reduced by 22 percent.', 'Transferred overburden volume is 22 percent less.'],
  ['Biaya tunai per ons emas turun menjadi 780 dolar AS.', 'Cash per ounce of gold costs dropped to $780.', 'Cash cost per ounce of gold drops to $780.'],
]
