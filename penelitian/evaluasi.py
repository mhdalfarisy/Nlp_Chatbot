"""
MineBrief ID - Script Evaluasi Kuantitatif
===========================================
Menghasilkan angka yang bisa ditaruh di slide / laporan UAS:

  1. ROUGE-1/2/L  - membandingkan 2 model ringkasan (bert2bert vs T5)
  2. BLEU         - kualitas terjemahan ID->EN (sacrebleu)
  3. Akurasi      - zero-shot classification vs kategori acuan

Cara pakai:
    python evaluasi.py                 # pakai dataset contoh (6 artikel tambang)
    python evaluasi.py --liputan6 100  # tambah 100 sampel dari id_liputan6
    python evaluasi.py --out hasil.csv # simpan tabel hasil ke CSV

Catatan metodologi: dataset contoh sengaja kecil (6 dokumen) karena fokusnya
adalah demonstrasi pipeline domain-specific. Untuk klaim statistik, jalankan
dengan flag --liputan6 agar evaluasi ringkasan memakai korpus publik
`fajrikoto/id_liputan6` (215.827 pasang dokumen-ringkasan).
"""

import argparse
import json
import time

import nlp_pipeline as nlp
from sample_data import ARTIKEL


# ---------------------------------------------------------------------------
# Metrik
# ---------------------------------------------------------------------------

def hitung_rouge(prediksi, referensi):
    """ROUGE-1, ROUGE-2, ROUGE-L (rata-rata f-measure)."""
    from rouge_score import rouge_scorer

    scorer = rouge_scorer.RougeScorer(
        ["rouge1", "rouge2", "rougeL"], use_stemmer=False
    )
    total = {"rouge1": 0.0, "rouge2": 0.0, "rougeL": 0.0}
    for p, r in zip(prediksi, referensi):
        skor = scorer.score(r, p)
        for k in total:
            total[k] += skor[k].fmeasure
    n = max(len(prediksi), 1)
    return {k: round(v / n, 4) for k, v in total.items()}


def hitung_bleu(prediksi, referensi):
    """BLEU dengan sacrebleu (referensi tunggal)."""
    import sacrebleu

    bleu = sacrebleu.corpus_bleu(prediksi, [referensi])
    chrf = sacrebleu.corpus_chrf(prediksi, [referensi])
    return {"bleu": round(bleu.score, 2), "chrf": round(chrf.score, 2)}


# ---------------------------------------------------------------------------
# Eksperimen
# ---------------------------------------------------------------------------

def eval_ringkasan(artikel):
    """Bandingkan dua model ringkasan pada korpus yang sama."""
    referensi = [a["ringkasan_acuan"] for a in artikel]
    hasil = {}

    for nama, model_id in [
        ("bert2bert", nlp.MODEL_SUM_BERT2BERT),
        ("t5-base", nlp.MODEL_SUM_T5),
    ]:
        print(f"\n[ringkasan] menjalankan {nama} ...")
        mulai = time.time()
        prediksi = []
        for i, a in enumerate(artikel, 1):
            prediksi.append(nlp.ringkas(a["teks"], model_id))
            print(f"  {i}/{len(artikel)} selesai")
        durasi = time.time() - mulai

        skor = hitung_rouge(prediksi, referensi)
        skor["detik_per_dokumen"] = round(durasi / max(len(artikel), 1), 2)
        skor["rata_panjang_kata"] = round(
            sum(len(p.split()) for p in prediksi) / max(len(prediksi), 1), 1
        )
        hasil[nama] = {"skor": skor, "prediksi": prediksi}

    return hasil


def eval_terjemahan(artikel):
    """BLEU terjemahan ID->EN pada ringkasan acuan."""
    print("\n[terjemahan] menjalankan opus-mt-id-en ...")
    sumber = [a["ringkasan_acuan"] for a in artikel]
    referensi = [a["terjemahan_acuan"] for a in artikel]
    prediksi = [nlp.terjemahkan(s, "id-en") for s in sumber]
    skor = hitung_bleu(prediksi, referensi)
    return {"skor": skor, "prediksi": prediksi}


def eval_klasifikasi(artikel):
    """Akurasi top-1 zero-shot classification vs kategori acuan."""
    print("\n[klasifikasi] menjalankan mDeBERTa zero-shot ...")
    benar, rincian = 0, []
    for a in artikel:
        hasil = nlp.klasifikasi(a["teks"])
        top1 = hasil["kategori"][0]["label"] if hasil["kategori"] else ""
        cocok = top1 == a.get("kategori_acuan")
        benar += int(cocok)
        rincian.append({
            "judul": a["judul"], "prediksi": top1,
            "acuan": a.get("kategori_acuan"), "benar": cocok,
            "prioritas": hasil["prioritas"],
        })
    akurasi = round(benar / max(len(artikel), 1), 4)
    return {"akurasi_top1": akurasi, "rincian": rincian}


def muat_liputan6(n):
    """Ambil n sampel dari split test id_liputan6 untuk evaluasi tambahan."""
    from datasets import load_dataset

    print(f"\n[liputan6] mengunduh {n} sampel split test ...")
    ds = load_dataset("fajrikoto/id_liputan6", "canonical", split=f"test[:{n}]")
    return [
        {"judul": f"liputan6-{i}", "teks": r["document"],
         "ringkasan_acuan": r["summary"], "terjemahan_acuan": "",
         "kategori_acuan": None}
        for i, r in enumerate(ds)
    ]


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def cetak_tabel(hasil_sum, hasil_mt, hasil_clf):
    print("\n" + "=" * 72)
    print("TABEL 1 - PERBANDINGAN MODEL RINGKASAN")
    print("=" * 72)
    print(f"{'Model':<14}{'ROUGE-1':>10}{'ROUGE-2':>10}{'ROUGE-L':>10}"
          f"{'det/dok':>10}{'kata':>8}")
    print("-" * 72)
    for nama, d in hasil_sum.items():
        s = d["skor"]
        print(f"{nama:<14}{s['rouge1']:>10.4f}{s['rouge2']:>10.4f}"
              f"{s['rougeL']:>10.4f}{s['detik_per_dokumen']:>10.2f}"
              f"{s['rata_panjang_kata']:>8.1f}")

    if hasil_mt:
        print("\n" + "=" * 72)
        print("TABEL 2 - KUALITAS TERJEMAHAN ID->EN")
        print("=" * 72)
        print(f"BLEU : {hasil_mt['skor']['bleu']}")
        print(f"chrF : {hasil_mt['skor']['chrf']}")

    if hasil_clf:
        print("\n" + "=" * 72)
        print("TABEL 3 - KLASIFIKASI KATEGORI (ZERO-SHOT)")
        print("=" * 72)
        print(f"Akurasi top-1: {hasil_clf['akurasi_top1']:.1%}\n")
        for r in hasil_clf["rincian"]:
            tanda = "OK " if r["benar"] else "X  "
            print(f"{tanda}{r['judul'][:40]:<42}-> {r['prediksi'][:28]}")


def main():
    ap = argparse.ArgumentParser(description="Evaluasi MineBrief ID")
    ap.add_argument("--liputan6", type=int, default=0,
                    help="jumlah sampel tambahan dari id_liputan6")
    ap.add_argument("--out", type=str, default="hasil_evaluasi.json",
                    help="file output JSON")
    args = ap.parse_args()

    artikel = list(ARTIKEL)
    hasil_mt = eval_terjemahan(artikel)
    hasil_clf = eval_klasifikasi(artikel)

    if args.liputan6 > 0:
        artikel = artikel + muat_liputan6(args.liputan6)

    hasil_sum = eval_ringkasan(artikel)
    cetak_tabel(hasil_sum, hasil_mt, hasil_clf)

    ringkas_json = {
        "jumlah_dokumen": len(artikel),
        "ringkasan": {k: v["skor"] for k, v in hasil_sum.items()},
        "terjemahan": hasil_mt["skor"],
        "klasifikasi": {"akurasi_top1": hasil_clf["akurasi_top1"]},
    }
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(ringkas_json, f, ensure_ascii=False, indent=2)
    print(f"\nHasil disimpan ke {args.out}")


if __name__ == "__main__":
    main()
