import os
import json
import time
import re

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

import nlp_pipeline as nlp
import mb_core as core
from mb_data import KATEGORI, SINGKAT, BENCH, bagi_data, UJI_TERJEMAHAN, PDF_AMMAN, UJI_QA_PDF

FOLDER = "hasil"
os.makedirs(FOLDER, exist_ok=True)
WARNA = ["#94a3b8", "#60a5fa", "#a78bfa", "#d4a017"]


def simpan(nama, data):
    path = os.path.join(FOLDER, "hasil_eksperimen.json")
    semua = {}
    if os.path.exists(path):
        with open(path) as f:
            semua = json.load(f)
    semua[nama] = data
    with open(path, "w") as f:
        json.dump(semua, f, indent=2, ensure_ascii=False)


def _teks(d):
    return d["judul"] + ". " + d["teks"]


def _skor(y_benar, y_pred):
    from sklearn.metrics import accuracy_score, f1_score
    return accuracy_score(y_benar, y_pred), f1_score(y_benar, y_pred, average="macro", labels=KATEGORI, zero_division=0)


def _tfidf(latih, uji):
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    vec = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)
    X = vec.fit_transform([_teks(d) for d in latih])
    clf = LogisticRegression(max_iter=3000, C=10.0).fit(X, [d["kategori"] for d in latih])
    return list(clf.predict(vec.transform([_teks(d) for d in uji])))


def _embedding(latih, uji):
    from sklearn.linear_model import LogisticRegression
    Xl = core.embed([_teks(d) for d in latih])
    clf = LogisticRegression(max_iter=3000, C=4.0).fit(Xl, [d["kategori"] for d in latih])
    return list(clf.predict(core.embed([_teks(d) for d in uji])))


def _zeroshot(uji):
    return [nlp.klasifikasi(_teks(d))["kategori"][0]["label"] for d in uji]


def _indobert(latih, uji, epoch=10, lr=4e-5, max_len=256, seed=42):
    import torch
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    torch.manual_seed(seed)
    nama = "indobenchmark/indobert-base-p1"
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    tok = AutoTokenizer.from_pretrained(nama)
    model = AutoModelForSequenceClassification.from_pretrained(nama, num_labels=len(KATEGORI)).to(dev)
    idx = {k: i for i, k in enumerate(KATEGORI)}
    enc = tok([_teks(d) for d in latih], truncation=True, max_length=max_len, padding=True, return_tensors="pt")
    y = torch.tensor([idx[d["kategori"]] for d in latih])
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    model.train()
    n = len(latih)
    for _ in range(epoch):
        urut = torch.randperm(n)
        for i in range(0, n, 4):
            b = urut[i:i + 4]
            out = model(input_ids=enc["input_ids"][b].to(dev), attention_mask=enc["attention_mask"][b].to(dev), labels=y[b].to(dev))
            out.loss.backward()
            opt.step()
            opt.zero_grad()
    model.eval()
    pred = []
    with torch.no_grad():
        for d in uji:
            e = tok(_teks(d), truncation=True, max_length=max_len, return_tensors="pt").to(dev)
            pred.append(KATEGORI[int(model(**e).logits.argmax(-1))])
    return pred


def eksperimen_klasifikasi(pakai_indobert=True):
    from sklearn.metrics import f1_score, confusion_matrix
    latih, uji = bagi_data(4)
    y = [d["kategori"] for d in uji]
    metode = [
        ("TF-IDF + LogReg (baseline)", lambda: _tfidf(latih, uji)),
        ("Embedding multilingual + LogReg (few-shot)", lambda: _embedding(latih, uji)),
        ("Zero-shot mDeBERTa-v3 (tanpa data latih)", lambda: _zeroshot(uji)),
    ]
    if pakai_indobert:
        metode.append(("IndoBERT fine-tune (few-shot)", lambda: _indobert(latih, uji)))
    baris, prediksi = [], {}
    for nama, fungsi in metode:
        t0 = time.time()
        try:
            pred = fungsi()
        except Exception as e:
            print(f"[!] {nama} gagal: {e}")
            continue
        detik = time.time() - t0
        akurasi, f1 = _skor(y, pred)
        prediksi[nama] = pred
        per_kelas = f1_score(y, pred, average=None, labels=KATEGORI, zero_division=0)
        baris.append({"Metode": nama, "Data latih": 0 if "Zero-shot" in nama else len(latih), "Akurasi": round(akurasi, 3),
                      "Macro-F1": round(f1, 3), "Waktu (detik)": round(detik, 1),
                      **{SINGKAT[k]: round(float(v), 2) for k, v in zip(KATEGORI, per_kelas)}})
        print(f"{nama:<45} akurasi={akurasi:.3f}  macro-F1={f1:.3f}  ({detik:.1f}s)")
    tabel = pd.DataFrame(baris)
    terbaik = tabel.sort_values("Macro-F1", ascending=False).iloc[0]["Metode"]
    cm = confusion_matrix(y, prediksi[terbaik], labels=KATEGORI)

    fig, ax = plt.subplots(1, 2, figsize=(13, 4.6), gridspec_kw={"width_ratios": [1.1, 1]})
    ax[0].barh(tabel["Metode"], tabel["Macro-F1"], color=WARNA[:len(tabel)])
    ax[0].set_xlim(0, 1)
    ax[0].set_xlabel("Macro-F1")
    ax[0].set_title("Perbandingan metode klasifikasi")
    for i, v in enumerate(tabel["Macro-F1"]):
        ax[0].text(v + 0.01, i, f"{v:.2f}", va="center")
    ax[1].imshow(cm, cmap="YlOrBr")
    lab = [SINGKAT[k] for k in KATEGORI]
    ax[1].set_xticks(range(6), lab, rotation=35, ha="right", fontsize=8)
    ax[1].set_yticks(range(6), lab, fontsize=8)
    for i in range(6):
        for j in range(6):
            ax[1].text(j, i, cm[i, j], ha="center", va="center", fontsize=9)
    ax[1].set_xlabel("Prediksi")
    ax[1].set_ylabel("Label benar")
    ax[1].set_title(f"Confusion matrix: {terbaik.split(' (')[0]}")
    plt.tight_layout()
    path = os.path.join(FOLDER, "eksperimen1_klasifikasi.png")
    plt.savefig(path, dpi=130)
    plt.close()

    salah = [{"Judul": d["judul"], "Label benar": SINGKAT[a], "Prediksi": SINGKAT[b]}
             for d, a, b in zip(uji, y, prediksi[terbaik]) if a != b]
    simpan("klasifikasi", {"tabel": baris, "terbaik": terbaik, "n_latih": len(latih), "n_uji": len(uji),
                           "salah": salah, "gambar": path})
    return tabel, terbaik, pd.DataFrame(salah), path


def _lead1(teks):
    k = core.pecah_kalimat(teks)
    return k[0] if k else teks[:200]


def eksperimen_ringkasan():
    from rouge_score import rouge_scorer
    from transformers import pipeline
    data = [d for d in BENCH if d.get("ringkasan")]
    sc = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=False)
    t5 = None
    try:
        t5 = pipeline("summarization", model="cahya/t5-base-indonesian-summarization-cased", device=core._device())
    except Exception as e:
        print("[!] t5-base tidak bisa dimuat:", e)

    def ringkas_t5(t):
        return t5(t, max_length=80, min_length=20, num_beams=4, no_repeat_ngram_size=2, truncation=True)[0]["summary_text"]

    metode = [("Lead-1 (kalimat pertama, baseline)", _lead1), ("bert2bert", nlp.ringkas)]
    if t5 is not None:
        metode.append(("t5-base", ringkas_t5))
    baris, contoh = [], {}
    for nama, f in metode:
        r1 = r2 = rl = 0.0
        t0 = time.time()
        keluaran = []
        for d in data:
            h = f(d["teks"])
            keluaran.append(h)
            s = sc.score(d["ringkasan"].lower(), h.lower())
            r1 += s["rouge1"].fmeasure
            r2 += s["rouge2"].fmeasure
            rl += s["rougeL"].fmeasure
        n = len(data)
        detik = (time.time() - t0) / n
        baris.append({"Model": nama, "ROUGE-1": round(r1 / n, 4), "ROUGE-2": round(r2 / n, 4), "ROUGE-L": round(rl / n, 4),
                      "Detik/dokumen": round(detik, 2), "Rata-rata kata": round(float(np.mean([len(k.split()) for k in keluaran])), 1)})
        contoh[nama] = keluaran[0]
        print(f"{nama:<36} R1={r1/n:.3f} R2={r2/n:.3f} RL={rl/n:.3f} ({detik:.2f}s/dok)")
    tabel = pd.DataFrame(baris)
    simpan("ringkasan", {"tabel": baris, "n": len(data), "contoh_dokumen": data[0]["judul"],
                         "acuan": data[0]["ringkasan"], "contoh": contoh})
    return tabel, contoh, data[0]


def unduh_pdf_amman(folder="."):
    import requests
    path = os.path.join(folder, PDF_AMMAN["file"])
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        return path
    r = requests.get(PDF_AMMAN["url"], timeout=60, headers={"User-Agent": "Mozilla/5.0"})
    r.raise_for_status()
    with open(path, "wb") as f:
        f.write(r.content)
    return path


def _norm(s):
    return re.sub(r"\s+", "", s.lower())


def _benar(jawaban, kunci):
    j = _norm(jawaban)
    return any(_norm(k) in j for k in kunci)


def eksperimen_qa_pdf(path_pdf):
    halaman = core.baca_pdf(path_pdf)
    indeks = core.IndeksDokumen(halaman)
    soal = []
    for q, kunci in UJI_QA_PDF:
        hal = [h["halaman"] for h in halaman if any(_norm(k) in _norm(h["teks"]) for k in kunci)]
        if not hal:
            print(f"[lewati] jawaban tidak ditemukan di PDF: {q}")
            continue
        soal.append((q, kunci, hal))
    print(f"PDF {len(halaman)} halaman, {len(indeks.passage)} passage, {len(soal)} pertanyaan valid")
    rinci, ringkas = [], []
    for nama, fungsi in [("Tanpa retrieval (seluruh dokumen, sliding window)", indeks.tanya_tanpa_retrieval),
                         ("Dengan retrieval (top-3 passage, embedding multilingual)", indeks.tanya)]:
        benar = hal_benar = 0
        waktu = []
        for q, kunci, hal in soal:
            r = fungsi(q)
            ok = _benar(r["jawaban"], kunci)
            okh = r["halaman"] in hal
            benar += ok
            hal_benar += okh
            waktu.append(r["detik"])
            rinci.append({"Metode": nama.split(" (")[0], "Pertanyaan": q, "Jawaban": r["jawaban"][:80], "Halaman": r["halaman"],
                          "Halaman acuan": ", ".join(map(str, hal)), "Benar": "ya" if ok else "tidak"})
        n = len(soal)
        ringkas.append({"Metode": nama, "Akurasi jawaban": round(benar / n, 3), "Akurasi halaman": round(hal_benar / n, 3),
                        "Detik/pertanyaan": round(float(np.mean(waktu)), 2)})
        print(f"{nama:<58} jawaban={benar}/{n} halaman={hal_benar}/{n} ({np.mean(waktu):.2f}s)")
    simpan("qa_pdf", {"tabel": ringkas, "n": len(soal), "halaman": len(halaman), "pdf": PDF_AMMAN["judul"], "rinci": rinci})
    return pd.DataFrame(ringkas), pd.DataFrame(rinci)


def _cakupan(teks, istilah):
    t = teks.lower()
    return sum(1 for i in istilah if i.lower() in t), len(istilah)


def eksperimen_glosarium():
    baris, total = [], {"Tanpa glosarium": [0, 0], "Dengan glosarium": [0, 0]}
    for kalimat, istilah in UJI_TERJEMAHAN:
        dasar, _ = core.terjemah_id_en(kalimat, glosarium=False)
        glos, _ = core.terjemah_id_en(kalimat, glosarium=True)
        a, n = _cakupan(dasar, istilah)
        b, _ = _cakupan(glos, istilah)
        total["Tanpa glosarium"][0] += a
        total["Dengan glosarium"][0] += b
        total["Tanpa glosarium"][1] += n
        total["Dengan glosarium"][1] += n
        baris.append({"Kalimat": kalimat, "Istilah wajib": ", ".join(istilah), "Tanpa glosarium": dasar,
                      "Dengan glosarium": glos, "Skor dasar": f"{a}/{n}", "Skor glosarium": f"{b}/{n}"})
    ringkas = [{"Metode": k, "Istilah benar": v[0], "Total istilah": v[1], "Akurasi istilah": round(v[0] / v[1], 3)} for k, v in total.items()]
    for r in ringkas:
        print(f"{r['Metode']:<18} akurasi istilah = {r['Akurasi istilah']:.1%} ({r['Istilah benar']}/{r['Total istilah']})")
    simpan("glosarium", {"tabel": ringkas, "n_kalimat": len(UJI_TERJEMAHAN), "contoh": baris[:6]})
    return pd.DataFrame(ringkas), pd.DataFrame(baris)


def grafik_ringkas():
    path = os.path.join(FOLDER, "hasil_eksperimen.json")
    with open(path) as f:
        h = json.load(f)
    fig, ax = plt.subplots(1, 3, figsize=(15, 4))
    if "ringkasan" in h:
        t = pd.DataFrame(h["ringkasan"]["tabel"])
        x = np.arange(len(t))
        for i, m in enumerate(["ROUGE-1", "ROUGE-2", "ROUGE-L"]):
            ax[0].bar(x + (i - 1) * 0.25, t[m], 0.25, label=m, color=WARNA[i + 1])
        ax[0].set_xticks(x, [m.split(" (")[0] for m in t["Model"]], fontsize=8)
        ax[0].set_title("Eksperimen 2: ROUGE ringkasan")
        ax[0].legend(fontsize=8)
    if "qa_pdf" in h:
        t = pd.DataFrame(h["qa_pdf"]["tabel"])
        x = np.arange(len(t))
        ax[1].bar(x - 0.2, t["Akurasi jawaban"], 0.4, label="Akurasi jawaban", color=WARNA[3])
        ax[1].bar(x + 0.2, t["Akurasi halaman"], 0.4, label="Akurasi halaman", color=WARNA[1])
        ax[1].set_xticks(x, ["Tanpa retrieval", "Dengan retrieval"])
        ax[1].set_ylim(0, 1)
        ax[1].set_title("Eksperimen 3: QA laporan PDF AMMAN")
        ax[1].legend(fontsize=8)
    if "glosarium" in h:
        t = pd.DataFrame(h["glosarium"]["tabel"])
        ax[2].bar(t["Metode"], t["Akurasi istilah"], color=[WARNA[0], WARNA[3]])
        ax[2].set_ylim(0, 1)
        for i, v in enumerate(t["Akurasi istilah"]):
            ax[2].text(i, v + 0.02, f"{v:.0%}", ha="center")
        ax[2].set_title("Eksperimen 4: akurasi istilah tambang")
    plt.tight_layout()
    out = os.path.join(FOLDER, "eksperimen_2_3_4.png")
    plt.savefig(out, dpi=130)
    plt.close()
    return out
