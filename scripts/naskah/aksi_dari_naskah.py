#!/usr/bin/env python3
"""Naskah (kolom `aksi`) -> data/aksi.json untuk aksiAt()/aksi_events.sh.

  python3 scripts/naskah/aksi_dari_naskah.py scripts/naskah/<slug>.json src/videos/<slug>/data
Baris `at` = [indeks baris global, indeks kata, offset frame]; indeks kata dicari dari `kata` di voice.json.
`reaksi:<gestur>` dilewati (gestur lewat bodyAt, bukan pustaka ACTIONS). `view` bawaan sideR (front untuk aksi frontal).
"""
import json, os, re, sys

naskah, ddir = sys.argv[1:3]
V = json.load(open(os.path.join(ddir, "voice.json")))
FRONT = {"startle", "cheer", "walkcome", "wave", "nausea", "jackbox"}
LOOP_ULANG = {"panjat": 3, "angkat_hape": 1, "carrywalk": 2}
norm = lambda s: re.sub(r"[^\w]", "", s.lower())
rows, gi = [], 0
lines_v = [ln for sc in V["scenes"] for ln in sc["lines"]]
for sc in json.load(open(naskah)):
    for ln in sc["lines"]:
        meta = next((x for x in ln[2:] if isinstance(x, dict)), None)
        if meta and meta.get("aksi") and not meta["aksi"].startswith("reaksi:"):
            ws = [norm(w["w"]) for w in lines_v[gi]["words"]]
            k = next((i for i, w in enumerate(ws) if w == norm(meta.get("kata", ""))), 0)
            r = {"tokoh": meta["tokoh"], "id": meta["aksi"], "at": [gi, k], "ulang": LOOP_ULANG.get(meta["aksi"], 1),
                 "view": "front" if meta["aksi"] in FRONT else "sideR"}
            rows.append(r)
        gi += 1
open(os.path.join(ddir, "aksi.json"), "w").write("[\n" + ",\n".join(" " + json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n")
print(f"{len(rows)} aksi -> {ddir}/aksi.json")
