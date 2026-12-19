"""Eksperimen klasifikasi sentimen dan aspek judul berita AMMAN.

Eksperimen 1  Sentimen (positif / netral / negatif), lima metode: lexicon InSet,
              TF-IDF + Logistic Regression, model sentimen pra-latih tanpa fine-tuning,
              sentence embedding multilingual + Logistic Regression, dan fine-tuning IndoBERT (3 seed).
Eksperimen 2  Aspek (7 kelas): TF-IDF + Logistic Regression, sentence embedding + Logistic Regression,
              dan fine-tuning IndoBERT.
Tambahan      Prediksi out-of-fold dari validasi silang 5-fold berbasis grup (peristiwa) untuk seluruh
              judul, dipakai pada analisis saham.

Keluaran: hasil/hasil_eksperimen.json, hasil/prediksi_cv.csv, hasil/cache/*

    python penelitian/eksperimen.py            # semua metode
    python penelitian/eksperimen.py --cepat    # tanpa IndoBERT
    python penelitian/eksperimen.py --lokal    # hanya model yang sudah tersedia di cache lokal
"""
import argparse
import json
import os
import re
import time
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline, make_union
from statsmodels.stats.contingency_tables import mcnemar

ROOT = Path(__file__).resolve().parent.parent
HASIL = ROOT / 'hasil'
CACHE = HASIL / 'cache'
SENT = ['negatif', 'netral', 'positif']
ASPEK = ['Keuangan & Saham', 'Produksi & Operasi', 'Smelter & Hilirisasi', 'Regulasi & Ekspor',
         'Lingkungan & Sosial', 'K3 & Insiden', 'Lainnya']
EMBED_MODEL = 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'
INDOBERT = 'indobenchmark/indobert-base-p1'
SIAP_PAKAI = {
    'RoBERTa sentimen Indonesia (w11wo)': 'w11wo/indonesian-roberta-base-sentiment-classifier',
    'IndoBERT sentimen (mdhugol)': 'mdhugol/indonesia-bert-sentiment-classification',
}
# Label model mdhugol tidak bernama; urutan kelas mengikuti kartu model.
LABEL_MDHUGOL = {'LABEL_0': 'positif', 'LABEL_1': 'netral', 'LABEL_2': 'negatif'}
LABEL_UMUM = {'positive': 'positif', 'neutral': 'netral', 'negative': 'negatif'}
SEEDS = [13, 42, 2026]


LOKAL = False  # --lokal: hanya model yang sudah tersedia di cache Hugging Face (koneksi lambat)


def sumber(repo):
    """Path model_lokal/<nama> jika model sudah diunduh manual (lihat model_lokal/unduh.sh); selain itu nama repositori Hugging Face."""
    p = ROOT / 'model_lokal' / repo.split('/')[-1]
    return str(p) if (p / 'SELESAI').exists() else repo  # penanda dibuat setelah kelengkapan unduhan diverifikasi


def tersedia(repo):
    """Di Colab semua model dapat diunduh. Dengan --lokal, model yang belum lengkap di cache dilewati."""
    if not LOKAL or sumber(repo) != repo:
        return True
    from huggingface_hub import snapshot_download
    try:
        p = Path(snapshot_download(repo, local_files_only=True))
    except Exception:
        return False
    return any((p / f).exists() for f in ['pytorch_model.bin', 'model.safetensors'])


def teks(df):
    return df['judul'].tolist()


# ---------------------------------------------------------------- metode
class Lexicon:
    """Skor = jumlah bobot polaritas kata (InSet). Ambang kelas netral dioptimasi pada data latih (macro-F1 tertinggi)."""

    def __init__(self):
        w = pd.concat([pd.read_csv(ROOT / 'data' / 'inset' / f, sep='\t') for f in ['positive.tsv', 'negative.tsv']])
        w = w.groupby('word')['weight'].sum()
        self.words = {k: v for k, v in w.items() if ' ' not in k}
        self.phrases = {k: v for k, v in w.items() if ' ' in k}

    def score(self, s):
        s = s.lower()
        total = 0
        for p, v in self.phrases.items():
            if p in s:
                total += v
                s = s.replace(p, ' ')
        return total + sum(self.words.get(t, 0) for t in re.findall(r'[a-z]+', s))

    def fit(self, X, y):
        sc = np.array([self.score(s) for s in X])
        best = (-1, 0, 0)
        for lo in range(-6, 1):
            for hi in range(0, 7):
                p = np.where(sc <= lo, 'negatif', np.where(sc >= hi, 'positif', 'netral'))
                f = f1_score(y, p, average='macro')
                if f > best[0]:
                    best = (f, lo, hi)
        self.lo, self.hi = best[1], best[2]
        return self

    def predict(self, X):
        sc = np.array([self.score(s) for s in X])
        return np.where(sc <= self.lo, 'negatif', np.where(sc >= self.hi, 'positif', 'netral'))


def tfidf_logreg():
    feats = make_union(TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True),
                       TfidfVectorizer(analyzer='char_wb', ngram_range=(3, 5), sublinear_tf=True))
    return make_pipeline(feats, LogisticRegression(max_iter=3000, C=5, class_weight='balanced'))


_embedder = None


def embed(texts):
    """Sentence embedding 384 dimensi (mean pooling, normalisasi L2), disimpan di cache."""
    global _embedder
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / 'embed.npz'
    store = dict(np.load(f, allow_pickle=True)) if f.exists() else {}
    known = dict(zip(store.get('texts', []), store.get('vectors', [])))
    todo = [t for t in dict.fromkeys(texts) if t not in known]
    if todo:
        from sentence_transformers import SentenceTransformer
        _embedder = _embedder or SentenceTransformer(EMBED_MODEL, device='cpu')
        for t, v in zip(todo, _embedder.encode(todo, batch_size=32, normalize_embeddings=True, show_progress_bar=False)):
            known[t] = v
        np.savez(f, texts=np.array(list(known), dtype=object), vectors=np.stack(list(known.values())))
    return np.stack([known[t] for t in texts])


class EmbedLogReg:
    def __init__(self, C=4.0):
        self.clf = LogisticRegression(max_iter=3000, C=C, class_weight='balanced')

    def fit(self, X, y):
        self.clf.fit(embed(X), y)
        return self

    def predict(self, X):
        return self.clf.predict(embed(X))


def siap_pakai(name, X):
    from transformers import pipeline
    f = CACHE / f'siap_pakai_{re.sub(r"[^a-z0-9]+", "_", name.lower())}.json'
    if f.exists():
        return np.array(json.loads(f.read_text(encoding='utf-8')))
    import torch
    clf = pipeline('text-classification', model=sumber(name), device=0 if torch.cuda.is_available() else -1)
    out = []
    for r in clf(X, batch_size=32, truncation=True):
        out.append(LABEL_MDHUGOL.get(r['label']) or LABEL_UMUM[r['label'].lower()])
    f.write_text(json.dumps(out), encoding='utf-8')
    return np.array(out)


def indobert(Xtr, ytr, Xte, labels, seed, tugas, epochs=4, lr=3e-5, batch=16, max_len=64):
    """Fine-tuning IndoBERT dengan hiperparameter tetap (tanpa data validasi terpisah karena ukuran data kecil)."""
    import torch
    from torch.utils.data import DataLoader, TensorDataset
    from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup

    f = CACHE / f'indobert_{tugas}_{seed}_{len(Xtr)}_{len(Xte)}.json'
    if f.exists():
        return np.array(json.loads(f.read_text(encoding='utf-8')))
    torch.manual_seed(seed)
    np.random.seed(seed)
    torch.set_num_threads(os.cpu_count())
    tok = AutoTokenizer.from_pretrained(sumber(INDOBERT))
    model = AutoModelForSequenceClassification.from_pretrained(sumber(INDOBERT), num_labels=len(labels))
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    model.to(dev)
    idx = {l: i for i, l in enumerate(labels)}

    def enc(X):
        e = tok(list(X), padding='max_length', truncation=True, max_length=max_len, return_tensors='pt')
        return e['input_ids'], e['attention_mask']

    ids, mask = enc(Xtr)
    y = torch.tensor([idx[v] for v in ytr])
    g = torch.Generator().manual_seed(seed)
    dl = DataLoader(TensorDataset(ids, mask, y), batch_size=batch, shuffle=True, generator=g)
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    steps = epochs * len(dl)
    sched = get_linear_schedule_with_warmup(opt, int(0.1 * steps), steps)
    model.train()
    t0 = time.time()
    for ep in range(epochs):
        for a, m, b in dl:
            loss = model(input_ids=a.to(dev), attention_mask=m.to(dev), labels=b.to(dev)).loss
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            opt.step()
            sched.step()
            opt.zero_grad()
        print(f'    {tugas} seed {seed} epoch {ep + 1}/{epochs} ({time.time() - t0:.0f} s)', flush=True)
    model.eval()
    ids, mask = enc(Xte)
    preds = []
    with torch.no_grad():
        for i in range(0, len(ids), 64):
            preds += model(input_ids=ids[i:i + 64].to(dev), attention_mask=mask[i:i + 64].to(dev)).logits.argmax(-1).tolist()
    out = [labels[p] for p in preds]
    f.write_text(json.dumps(out), encoding='utf-8')
    return np.array(out)


# ---------------------------------------------------------------- evaluasi
def bootstrap_f1(y, p, n=2000, seed=0):
    rng = np.random.default_rng(seed)
    y, p = np.asarray(y), np.asarray(p)
    vals = [f1_score(y[i], p[i], average='macro') for i in (rng.integers(0, len(y), len(y)) for _ in range(n))]
    return [round(float(np.percentile(vals, 2.5)), 3), round(float(np.percentile(vals, 97.5)), 3)]


def nilai(y, p, labels, detik=None):
    rep = classification_report(y, p, labels=labels, output_dict=True, zero_division=0)
    return {'akurasi': round(accuracy_score(y, p), 3), 'macro_f1': round(f1_score(y, p, labels=labels, average='macro'), 3),
            'ci95_macro_f1': bootstrap_f1(y, p), 'f1_per_kelas': {l: round(rep[l]['f1-score'], 3) for l in labels},
            'confusion': confusion_matrix(y, p, labels=labels).tolist(), **({'detik': round(detik, 1)} if detik is not None else {})}


def uji_mcnemar(y, a, b):
    y, a, b = map(np.asarray, (y, a, b))
    ra, rb = a == y, b == y
    t = [[int(np.sum(ra & rb)), int(np.sum(ra & ~rb))], [int(np.sum(~ra & rb)), int(np.sum(~ra & ~rb))]]
    return {'hanya_a_benar': t[0][1], 'hanya_b_benar': t[1][0], 'p': round(float(mcnemar(t, exact=True).pvalue), 4)}


# ---------------------------------------------------------------- jalankan
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cepat', action='store_true', help='lewati IndoBERT')
    ap.add_argument('--lokal', action='store_true', help='hanya model yang sudah ada di cache')
    args = ap.parse_args()
    global LOKAL
    LOKAL = args.lokal
    if not args.cepat and not tersedia(INDOBERT):
        print(f'  {INDOBERT} belum tersedia, IndoBERT dilewati')
        args.cepat = True
    CACHE.mkdir(parents=True, exist_ok=True)
    d = pd.read_csv(ROOT / 'data' / 'berita_label.csv')
    tr, te = d[d['bagian'] == 'latih'], d[d['bagian'] == 'uji']
    Xtr, Xte = teks(tr), teks(te)
    hasil = {'data': {'latih': len(tr), 'uji': len(te), 'sumber_label': d['sumber_label'].value_counts().to_dict(),
                      'sentimen_uji': te['sentimen'].value_counts().to_dict(), 'aspek_uji': te['aspek'].value_counts().to_dict()}}
    pred = {}

    # Eksperimen 1: sentimen
    print('Eksperimen 1: sentimen')
    e1 = {}
    for name, make in [('Lexicon InSet', Lexicon), ('TF-IDF + LogReg', tfidf_logreg), ('Embedding multilingual + LogReg', EmbedLogReg)]:
        t = time.time()
        p = make().fit(Xtr, tr['sentimen']).predict(Xte)
        e1[name] = nilai(te['sentimen'], p, SENT, time.time() - t)
        pred[name] = p
        print(f'  {name}: macro-F1 {e1[name]["macro_f1"]}')
    for name, model in SIAP_PAKAI.items():
        cached = CACHE / f'siap_pakai_{re.sub(r"[^a-z0-9]+", "_", model.lower())}.json'
        if not cached.exists() and not tersedia(model):
            print(f'  {model} belum tersedia, dilewati')
            continue
        t = time.time()
        p = siap_pakai(model, Xte)
        e1[name + ' (tanpa latih)'] = nilai(te['sentimen'], p, SENT, time.time() - t)
        pred[name + ' (tanpa latih)'] = p
        print(f'  {name}: macro-F1 {e1[name + " (tanpa latih)"]["macro_f1"]}')
    if not args.cepat:
        runs = []
        for s in SEEDS:
            t = time.time()
            p = indobert(Xtr, tr['sentimen'].tolist(), Xte, SENT, s, 'sentimen')
            runs.append((nilai(te['sentimen'], p, SENT, time.time() - t), p))
        f1s = [r[0]['macro_f1'] for r in runs]
        best = int(np.argsort(f1s)[len(f1s) // 2])  # seed dengan macro-F1 median sebagai representasi
        e1['IndoBERT fine-tune'] = {**runs[best][0], 'macro_f1_per_seed': f1s, 'macro_f1_rata2': round(float(np.mean(f1s)), 3),
                                    'macro_f1_sd': round(float(np.std(f1s)), 3)}
        pred['IndoBERT fine-tune'] = runs[best][1]
        print(f'  IndoBERT: macro-F1 per seed {f1s}')
    urut = sorted(e1, key=lambda k: -e1[k]['macro_f1'])
    hasil['sentimen'] = {'metode': e1, 'urutan': urut,
                         'mcnemar_terbaik_vs_kedua': {'a': urut[0], 'b': urut[1], **uji_mcnemar(te['sentimen'], pred[urut[0]], pred[urut[1]])}}
    salah = te.assign(prediksi=pred[urut[0]])
    hasil['sentimen']['contoh_salah'] = salah[salah['prediksi'] != salah['sentimen']][['judul', 'sentimen', 'prediksi', 'aspek']].head(40).to_dict('records')

    # Eksperimen 2: aspek
    print('Eksperimen 2: aspek')
    e2, pa = {}, {}
    for name, make in [('TF-IDF + LogReg', tfidf_logreg), ('Embedding multilingual + LogReg', EmbedLogReg)]:
        t = time.time()
        p = make().fit(Xtr, tr['aspek']).predict(Xte)
        e2[name] = nilai(te['aspek'], p, ASPEK, time.time() - t)
        pa[name] = p
        print(f'  {name}: macro-F1 {e2[name]["macro_f1"]}')
    if not args.cepat:
        runs = []
        for s in SEEDS:
            t = time.time()
            p = indobert(Xtr, tr['aspek'].tolist(), Xte, ASPEK, s, 'aspek', epochs=5)
            runs.append((nilai(te['aspek'], p, ASPEK, time.time() - t), p))
        f1s = [r[0]['macro_f1'] for r in runs]
        best = int(np.argsort(f1s)[len(f1s) // 2])
        e2['IndoBERT fine-tune'] = {**runs[best][0], 'macro_f1_per_seed': f1s, 'macro_f1_rata2': round(float(np.mean(f1s)), 3),
                                    'macro_f1_sd': round(float(np.std(f1s)), 3)}
        pa['IndoBERT fine-tune'] = runs[best][1]
        print(f'  IndoBERT: macro-F1 per seed {f1s}')
    urut2 = sorted(e2, key=lambda k: -e2[k]['macro_f1'])
    hasil['aspek'] = {'metode': e2, 'urutan': urut2,
                      'mcnemar_terbaik_vs_kedua': {'a': urut2[0], 'b': urut2[1], **uji_mcnemar(te['aspek'], pa[urut2[0]], pa[urut2[1]])}}

    # Prediksi out-of-fold untuk seluruh judul dengan TF-IDF + Logistic Regression (model yang juga dipakai untuk inferensi di browser)
    print('Validasi silang 5 lipatan')
    cv = d[['id', 'tanggal', 'judul', 'sentimen', 'aspek', 'bagian']].copy()
    cv['pred_sentimen'], cv['pred_aspek'] = '', ''
    X = np.array(teks(d), dtype=object)
    for a, b in GroupKFold(n_splits=5).split(X, groups=d['kelompok']):
        for col, target in [('pred_sentimen', 'sentimen'), ('pred_aspek', 'aspek')]:
            clf = tfidf_logreg().fit(list(X[a]), d[target].iloc[a])
            cv.loc[cv.index[b], col] = clf.predict(list(X[b]))
    cv.to_csv(HASIL / 'prediksi_cv.csv', index=False, encoding='utf-8')
    hasil['validasi_silang'] = {'sentimen': nilai(cv['sentimen'], cv['pred_sentimen'], SENT),
                                'aspek': nilai(cv['aspek'], cv['pred_aspek'], ASPEK)}
    print(f'  CV sentimen macro-F1 {hasil["validasi_silang"]["sentimen"]["macro_f1"]}, aspek {hasil["validasi_silang"]["aspek"]["macro_f1"]}')

    (HASIL / 'hasil_eksperimen.json').write_text(json.dumps(hasil, ensure_ascii=False, indent=1), encoding='utf-8')
    print('Tersimpan di', HASIL / 'hasil_eksperimen.json')


if __name__ == '__main__':
    main()
