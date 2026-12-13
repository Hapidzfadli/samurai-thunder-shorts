"""Narasi ElevenLabs (satu file utuh) -> format voice_vox.py (voice.json + wav) agar pipeline build_<slug>.py tetap sama.

  python3 scripts/audio/eleven_ke_voice.py <naskah.json> <elevenlabs.mp3> <dir data video> <keluaran.wav>

STANDAR (13 Des 2026, pilihan pengguna): narasi ElevenLabs dipakai APA ADANYA — tanpa percepatan (atempo)
dan tanpa merapatkan jeda. Durasi video diatur lewat panjang naskah sebelum generate, bukan dengan memadatkan suara.
Opsi lama `--tempo X` / `--jeda MAKS JADI` hanya untuk video arsip; jangan dipakai untuk video baru.
Langkah: dekode -> faster-whisper (CPU, `small`, kata ber-cap waktu) -> kata naskah (ejaan benar) diberi waktu lewat E.align_script
untuk SELURUH teks sekaligus -> batas kalimat & adegan -> voice.json {fps, totalFrames, scenes[lines[...]]}.
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402

FPS = 30
SR = E.SR
naskah, mp3, ddir, wav_out = sys.argv[1:5]
tempo = float(sys.argv[sys.argv.index("--tempo") + 1]) if "--tempo" in sys.argv else 1.0
JEDA_MAKS, JEDA_JADI = (float(sys.argv[sys.argv.index("--jeda") + k]) for k in (1, 2)) if "--jeda" in sys.argv else (1e9, 0.45)  # bawaan: jeda tidak diubah

# 1) dekode + tempo
tmp = tempfile.mkdtemp()
t1 = os.path.join(tmp, "a.wav")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-af", f"atempo={tempo}", "-ac", "1", "-ar", str(SR), t1], check=True)
sr, x = wavfile.read(t1)
x = x.astype(np.float32) / (32768.0 if x.dtype == np.int16 else 1.0)

# 2) rapatkan jeda panjang
hop = int(0.01 * SR)
rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same"))[::hop]
sil = rms < (rms.max() * 10 ** (-38 / 20))
keep = np.ones(len(x), bool)
i = 0
while i < len(sil):
    if sil[i]:
        j = i
        while j < len(sil) and sil[j]:
            j += 1
        dur = (j - i) * 0.01
        if dur > JEDA_MAKS and i > 0 and j < len(sil):
            cut0 = int((i * 0.01 + JEDA_JADI / 2) * SR)
            cut1 = int((j * 0.01 - JEDA_JADI / 2) * SR)
            keep[cut0:cut1] = False
        i = j
    else:
        i += 1
y = x[keep]
print(f"durasi: asli {len(x) / SR:.1f} dtk -> rapat {len(y) / SR:.1f} dtk (tempo {tempo})")
wavfile.write(wav_out, SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))

# 3) whisper kata
from faster_whisper import WhisperModel  # noqa: E402

m = WhisperModel("small", device="cpu", compute_type="int8")
from scipy.signal import resample_poly  # noqa: E402

y16 = resample_poly(y, 160, 441).astype(np.float32)  # 44,1 kHz -> 16 kHz (array: hindari dekoder av)
segs, _ = m.transcribe(y16, language="id", word_timestamps=True, beam_size=5, vad_filter=False)
wsec = [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in s.words if w.word.strip()]
print(f"whisper: {len(wsec)} kata")

# 4) kata naskah global -> baris & adegan
N = json.load(open(naskah))
lines = [(si, l) for si, sc in enumerate(N) for l in sc["lines"]]
full = " ".join(l[1] for _, l in lines)
SAT = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"]


def eja(n: int) -> list:
    """angka -> kata Indonesia (cukup untuk naskah: < 1 juta)"""
    if n < 10:
        return [SAT[n]] if n else ["nol"]
    if n < 20:
        return ["sepuluh"] if n == 10 else ["sebelas"] if n == 11 else [SAT[n - 10], "belas"]
    if n < 100:
        return [SAT[n // 10], "puluh"] + (eja(n % 10) if n % 10 else [])
    if n < 1000:
        return (["seratus"] if n // 100 == 1 else [SAT[n // 100], "ratus"]) + (eja(n % 100) if n % 100 else [])
    return (["seribu"] if n // 1000 == 1 else eja(n // 1000) + ["ribu"]) + (eja(n % 1000) if n % 1000 else [])


def norm(w: str) -> str:
    return E.norm_word(w).replace("-", "")


# token whisper (angka dieja; kata ulang "pura-pura" dipisah) & token naskah
wt = []
for w, a, b in wsec:
    d = w.strip(".,!?:;").replace(".", "")
    parts = eja(int(d)) if d.isdigit() else [p for p in w.replace("-", " ").split() if p]
    for j, p in enumerate(parts):  # waktu dibagi rata untuk pecahan
        wt.append((norm(p), a + (b - a) * j / len(parts), a + (b - a) * (j + 1) / len(parts)))
sw = full.split()
st = []  # (indeks kata naskah, token)
for i, w in enumerate(sw):
    for p in w.replace("-", " ").split():
        st.append((i, norm(p)))
import difflib  # noqa: E402

sm = difflib.SequenceMatcher(None, [s[1] for s in st], [w[0] for w in wt], autojunk=False)
anc = {}
for blk in sm.get_matching_blocks():
    for d in range(blk.size):
        anc.setdefault(st[blk.a + d][0], []).append(wt[blk.b + d][1:])
print(f"jangkar: {len(anc)}/{len(sw)} kata naskah cocok dengan whisper")
xs = sorted(anc)
A = np.interp(range(len(sw)), xs, [min(t[0] for t in anc[i]) for i in xs])
B = np.interp(range(len(sw)), xs, [max(t[1] for t in anc[i]) for i in xs])
for i in range(len(sw)):  # kata tanpa jangkar: bagi rata celah antar tetangga
    if i not in anc:
        A[i] = B[i - 1] if i > 0 else A[i]
B = np.maximum(B, A + 0.05)
al = [(w, float(A[i]), float(B[i])) for i, w in enumerate(sw)]
k = 0
scenes = []
for si, sc in enumerate(N):
    outl = []
    for l in sc["lines"]:
        n = len(l[1].split())
        ws = al[k:k + n]
        k += n
        a, b = ws[0][1], ws[-1][2]
        rel = [[w, round(wa - a, 3), round(wb - a, 3)] for w, wa, wb in wsec if wa >= a - 0.05 and wb <= b + 0.05]
        outl.append({"style": l[0], "voice": "elevenlabs", "text": l[1], "wordsSec": rel, "from": round(a * FPS), "to": round(b * FPS),
                     "words": [{"w": w, "from": round(wa * FPS), "to": round(wb * FPS)} for w, wa, wb in ws]})
    scenes.append({"scene": sc["scene"], "from": outl[0]["from"], "to": outl[-1]["to"], "lines": outl})
json.dump({"fps": FPS, "totalFrames": round(len(y) / SR * FPS), "scenes": scenes}, open(os.path.join(ddir, "voice.json"), "w"), ensure_ascii=False, indent=1)
print(f"voice.json: {len(scenes)} adegan, {k} kata naskah")
