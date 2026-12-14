#!/usr/bin/env python3
"""Susun prompt ElevenLabs (eleven_v4 + tag ekspresi) dari naskah — STANDAR NARASI (13 Des 2026).

Pakai:  python3 scripts/audio/eleven_prompt.py scripts/naskah/<slug>.json [--format komedi|panduan|misteri]

Format baris naskah: [emosi, teks, {opsional}]. Kunci opsional di dict:
  "tag"  : tag ElevenLabs untuk kalimat ini, mis. "laughs" / "deadpan" / "surprised".
           Bila tidak ada, dipetakan dari kolom emosi (EMOSI_KE_TAG).
           "-" = jangan beri tag (lanjut nada kalimat sebelumnya).
  "ucap" : ejaan yang DIUCAPKAN bila beda dari teks subtitle (mis. "be em ka ge").
           Singkatan di UCAP_UMUM dieja otomatis.
Teks subtitle/naskah tetap memakai ejaan aslinya (TNT, BMKG); `eleven_ke_voice.py`
mencocokkan kata naskah dengan Whisper, jadi prompt boleh beda ejaan.

Keluaran: prompt siap tempel ke creative_generate_speech (model eleven_v4, voice Hary
IrYd4UHXbHwNdmPDOwLF, generations_count 1), jumlah kata, perkiraan durasi.
"""
import json
import re
import sys

EMOSI_KE_TAG = {
    "santai": "playful", "halus": "softly", "narasi": "warm", "tegas": "confident",
    "tegang": "surprised", "bisik": "whispers", "serius": "serious", "misteri": "mysterious",
}
UCAP_UMUM = {"TNT": "te en te", "BMKG": "be em ka ge", "IPB": "i pe be", "SNI": "es en i", "PLN": "pe el en"}
KATA_PER_DTK = 2.2   # Hary eleven_v4 tanpa pemadatan: 162 kata = 73,9 dtk (Lompat Bareng)
EKOR_DTK = 1.3
TARGET = {"komedi": (60, 65), "panduan": (85, 95), "misteri": (95, 100)}


def ucap(teks: str) -> str:
    for k, v in UCAP_UMUM.items():
        teks = re.sub(rf"\b{k}\b", v, teks)
    return teks


def main() -> None:
    args = sys.argv[1:]
    fmt = None
    if "--format" in args:
        i = args.index("--format"); fmt = args[i + 1]; del args[i:i + 2]
    naskah = json.load(open(args[0]))
    paragraf, n_kata, tag_terakhir = [], 0, None
    # aturan pengguna 14 Des 2026: pembuka (3 kalimat pertama) TIDAK BOLEH berbisik/pelan — suara penuh dan bertenaga
    PELAN = {"whispers", "whisper", "softly", "quietly"}
    awal = [l for sc in naskah for l in sc["lines"]][:3]
    for k, l in enumerate(awal):
        o = l[2] if len(l) > 2 and isinstance(l[2], dict) else {}
        t = o.get("tag", EMOSI_KE_TAG.get(l[0], "playful"))
        if t in PELAN or l[0] == "bisik":
            sys.exit(f"GAGAL: kalimat pembuka ke-{k + 1} berbisik/pelan ([{t}]): \"{l[1]}\" — hook wajib suara penuh "
                     "([serious]/[curious]/[excited]/[mysterious] bersuara penuh); bisikan hanya untuk pengungkapan di tengah/akhir.")
    for sc in naskah:
        kal = []
        for l in sc["lines"]:
            emosi, teks = l[0], l[1]
            opsi = l[2] if len(l) > 2 and isinstance(l[2], dict) else {}
            n_kata += len(teks.split())
            tag = opsi.get("tag", EMOSI_KE_TAG.get(emosi, "playful"))
            ucapan = opsi.get("ucap", ucap(teks))
            if tag and tag != "-" and tag != tag_terakhir:
                kal.append(f"[{tag}] {ucapan}")
                tag_terakhir = tag
            else:
                kal.append(ucapan)
        paragraf.append(" ".join(kal))
    prompt = "\n\n".join(paragraf)
    dur = n_kata / KATA_PER_DTK + EKOR_DTK
    print(prompt)
    print(f"\n--- {n_kata} kata naskah · perkiraan {dur:.1f} dtk (Hary eleven_v4, {KATA_PER_DTK} kata/dtk + ekor {EKOR_DTK} dtk)")
    if fmt:
        a, b = TARGET[fmt]
        lo, hi = round((a - EKOR_DTK) * KATA_PER_DTK), round((b - EKOR_DTK) * KATA_PER_DTK)
        status = "OK" if lo <= n_kata <= hi else ("PANGKAS naskah" if n_kata > hi else "TAMBAH naskah")
        print(f"--- target {fmt} {a}-{b} dtk = {lo}-{hi} kata → {status}")


if __name__ == "__main__":
    main()
