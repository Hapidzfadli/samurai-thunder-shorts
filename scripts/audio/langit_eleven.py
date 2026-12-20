"""Langit Nusantara v3 — narasi ElevenLabs (Hary, eleven_v4, satu take) + musik + SFX sinkron aksi v3.

  python scripts/audio/langit_eleven.py public/audio/langit_elevenlabs.mp3

1. faster-whisper memberi waktu kata pada take utuh; kata naskah (ejaan asli) dijajarkan lewat
   sfx_engine.align_script -> potongan per kalimat (26 baris `lines` dari langit.py).
2. Tiap kalimat ditempatkan APA ADANYA (tanpa atempo) pada detik desainnya, tidak lebih awal,
   dan tidak tumpang tindih dengan kalimat sebelumnya (jeda >= 0,12 dtk).
3. Musik (skor asli langit.py) + SFX ditempatkan tepat di frame aksi adegan v3
   (src/videos/langit-3d/index.tsx: IMPACTS, BOLTS, peluncuran, tembakan, dsb.).
4. Keluaran: public/audio/langit_master.mp3 (-14 LUFS), out/langit/voice.wav (narasi saja),
   src/videos/langit-nusantara/captions.json (waktu kata nyata), src/videos/langit-3d/envelope.json.
"""
import json, os, re, subprocess as sp, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402

src = open("scripts/audio/langit.py", encoding="utf-8").read()
ns: dict = {}
exec(src[src.index("lines=[") : src.index("async def get")], ns)
lines = ns["lines"]
mp3 = sys.argv[1]
out = Path("out/langit")
out.mkdir(parents=True, exist_ok=True)
R = 24000


def read(p, af="anull"):
    return np.frombuffer(sp.check_output(["ffmpeg", "-loglevel", "error", "-i", str(p), "-af", af, "-f", "f32le", "-ac", "1", "-ar", str(R), "-"]), np.float32).copy()


# ------------------------------------------------------------------ 1. waktu kata
vo = read(mp3, "highpass=f=80,acompressor=threshold=0.08:ratio=2.5:attack=5:release=90")
cache = out / "eleven_words.json"
if not cache.exists():
    from faster_whisper import WhisperModel

    m = WhisperModel("small", device="cpu", compute_type="int8")
    a16 = np.frombuffer(sp.check_output(["ffmpeg", "-loglevel", "error", "-i", mp3, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"]), np.float32).copy()
    segs, _ = m.transcribe(a16, language="id", word_timestamps=True, vad_filter=False)
    cache.write_text(json.dumps([(w.word.strip(), w.start, w.end) for s in segs for w in s.words]))
wsec = [tuple(w) for w in json.loads(cache.read_text())]
print("whisper:", len(wsec), "kata |", " ".join(w for w, _, _ in wsec)[:400])
ucap = lambda s: s.replace("2047", "dua ribu empat puluh tujuh").replace("Aegis Titan", "Ejis Taitan").replace("Garuda X", "Garuda eks")
script = " ".join(ucap(s) for _, _, s in lines)
al = E.align_script(script, wsec, len(vo) / R)
# kata per baris
idx, spans = 0, []
for a, b, s in lines:
    n = len(ucap(s).split())
    ws = al[idx : idx + n]
    idx += n
    spans.append((ws[0][1], ws[-1][2], ws))


def snap(t, back):
    """Geser batas potong ke lembah energi terdekat (±0,18 dtk) agar tidak memotong suku kata."""
    hop = int(0.005 * R)
    i0, i1 = max(0, int((t - 0.18) * R)), min(len(vo), int((t + 0.18) * R))
    seg = vo[i0:i1]
    if len(seg) < hop * 2:
        return t
    e = np.sqrt(np.convolve(seg**2, np.ones(hop) / hop, "same"))
    w = np.linspace(1.4, 0.6, len(e)) if back else np.linspace(0.6, 1.4, len(e))
    return (i0 + int(np.argmin(e * w))) / R


# jeda diam alami di take (>= 0,1 dtk, < puncak-38 dB): satu-satunya tempat boleh memotong
_h = R // 100
_db = 20 * np.log10(np.array([np.sqrt(np.mean(vo[i : i + _h] ** 2)) for i in range(0, len(vo) - _h, _h)]) + 1e-9)
_sil = _db < _db.max() - 38
GAPS, _i = [], 0
while _i < len(_sil):
    _j = _i
    while _j < len(_sil) and _sil[_j]:
        _j += 1
    if _j - _i >= 10:
        GAPS.append((_i / 100, _j / 100))
    _i = max(_j, _i + 1)


def cut_between(end_prev, start_next):
    """Titik potong = tengah jeda diam yang paling dekat dengan batas kalimat versi Whisper."""
    mid = (end_prev + start_next) / 2
    g = min(GAPS, key=lambda g: 0 if g[0] <= mid <= g[1] else min(abs(g[0] - mid), abs(g[1] - mid)))
    return (g[0] + g[1]) / 2


# kata pertama tiap kalimat dicari berurutan di kata Whisper mentah (lebih tepat dari perataan proporsional)
nw = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
WN = [nw(w) for w, _, _ in wsec]
starts, pos = [0], 0
for k in range(1, len(lines)):
    first = nw(ucap(lines[k][2]).split()[0])
    prev_n = len(lines[k - 1][2].split())
    j = pos + max(1, prev_n - 4)
    while j < len(WN) and WN[j] != first:
        j += 1
    assert j < len(WN), f"kalimat {k} ({first}) tidak ketemu di Whisper"
    starts.append(j)
    pos = j


def cut_between(end_prev, start_next):
    """Titik potong = tengah jeda diam terbesar di antara akhir kalimat dan awal kalimat berikutnya."""
    # cap waktu Whisper bisa meleset sampai ±0,4 dtk (cenderung terlalu awal): cari di jendela lebar,
    # utamakan jeda terpanjang, beri penalti bila jauh melewati awal kalimat berikutnya
    cand = [g for g in GAPS if (g[0] + g[1]) / 2 >= end_prev - 0.15 and g[0] < start_next + 0.6]
    if not cand:
        return (end_prev + start_next) / 2
    g = max(cand, key=lambda g: (g[1] - g[0]) - 0.6 * max(0, g[0] - start_next))
    return (g[0] + g[1]) / 2


BOUND = [cut_between(wsec[starts[k + 1] - 1][2], wsec[starts[k + 1]][1]) for k in range(len(lines) - 1)]
print("potong di jeda:", [round(b, 2) for b in BOUND])

# ------------------------------------------------------------------ 2. tempatkan kalimat
mix = np.zeros(90 * R)
voice = np.zeros(90 * R)


WARP = json.load(open("src/videos/langit-3d/warp.json"))  # [detik nyata, detik desain]


def to_real(d):
    """Waktu desain adegan -> detik video (pembuka direntang mengikuti narasi)."""
    return float(np.interp(d, [k[1] for k in WARP], [k[0] for k in WARP]))


def put(buf, a, x, vol):
    i = round(to_real(a) * R)
    n = min(len(x), len(buf) - i)
    if n > 0:
        buf[i : i + n] += x[:n] * (vol / max(1e-4, abs(x).max()))


caps, prev_end, report, PLACE = [], 0.0, [], []
for k, ((a, b, s), (ws0, we0, ws)) in enumerate(zip(lines, spans)):
    s0 = BOUND[k - 1] if k else 0.0
    s1 = BOUND[k] if k < len(BOUND) else len(vo) / R
    # pangkas diam di tepi: sisakan 0,06 dtk di depan dan 0,18 dtk di belakang (ekor kata utuh)
    i_a, i_b = int(s0 * 100), int(s1 * 100)
    loud = np.where(~_sil[i_a:i_b])[0]
    if len(loud):
        s0, s1 = max(s0, (i_a + loud[0]) / 100 - 0.06), min(s1, (i_a + loud[-1] + 1) / 100 + (0.1 if k >= 21 else 0.18))
    x = vo[int(s0 * R) : int(s1 * R)].copy()
    # kata per baris dari Whisper mentah (bukan perataan proporsional seluruh take)
    raw = wsec[starts[k] : starts[k + 1] if k + 1 < len(starts) else len(wsec)]
    ws = E.align_script(s, [(w, ta - raw[0][1], tb - raw[0][1]) for w, ta, tb in raw], raw[-1][2] - raw[0][1])
    ws = [(w, ta + raw[0][1], tb + raw[0][1]) for w, ta, tb in ws]
    if k == len(lines) - 1:  # kalimat penutup: jeda "sana... membuka" dirapatkan 0,25 dtk (di dalam diam) agar "mata" utuh sebelum 90 dtk
        inner = [g for g in GAPS if g[0] > s0 + 0.2 and g[1] < s1 - 0.2 and g[1] - g[0] > 0.35]
        if inner:
            g = max(inner, key=lambda g: g[1] - g[0])
            c0, c1 = int(((g[0] + g[1]) / 2 - 0.125 - s0) * R), int(((g[0] + g[1]) / 2 + 0.125 - s0) * R)
            x = np.concatenate([x[:c0], x[c1:]])
            shift_at = (g[0] + g[1]) / 2
            ws = [(w, ta - (0.25 if ta > shift_at else 0), tb - (0.25 if tb > shift_at else 0)) for w, ta, tb in ws]
    f = min(len(x) // 4, 480)  # 20 ms, jatuh di dalam jeda diam
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    at = max(a - (0.1 if k == 21 else 0), prev_end + (0.05 if k >= 22 else 0.12))
    if at + len(x) / R > 89.95:  # kalimat terakhir: lebih baik mepet daripada menumpuk
        x = x[: int((89.95 - at) * R)]
        x[-480:] *= np.linspace(1, 0, 480)
    voice[round(at * R) : round(at * R) + len(x)] += x[: len(voice) - round(at * R)]
    prev_end = at + len(x) / R
    report.append((k, a, round(at, 2), round(prev_end, 2), b, s))
    PLACE.append((at, s0))
    # subtitle 1–3 kata dengan waktu kata nyata (ejaan asli layar)
    words = s.split()
    shown = [(words[j] if j < len(words) else w, at + (ta - s0), at + (tb - s0)) for j, (w, ta, tb) in enumerate(ws)]
    pieces = [shown[j : j + 3] for j in range(0, len(shown), 3)]
    if len(pieces) > 1 and len(pieces[-1]) == 1:
        pieces[-2].extend(pieces.pop())
    for j, part in enumerate(pieces):
        end = pieces[j + 1][0][1] if j + 1 < len(pieces) else max(part[-1][2] + 0.35, min(b, prev_end + 0.4))
        caps.append([round(part[0][1], 3), round(end, 3), " ".join(w for w, _, _ in part)])
for k, a, at, end, b, s in report:
    print(f"{k:2d} desain {a:5.2f}-{b:5.2f}  suara {at:5.2f}-{end:5.2f}  {'GESER +%.2f' % (at - a) if at - a > 0.05 else ''}{' LEWAT %.2f' % (end - b) if end - b > 0.05 else ''}  {s}")
peak = abs(voice).max()
mix += voice * (0.8 / peak)
wavfile.write(out / "voice.wav", R, (voice / peak * 0.9).astype("float32"))
json.dump(caps, open("src/videos/langit-nusantara/captions.json", "w"), indent=1)
json.dump([[a, at, end] for _, a, at, end, _, _ in report], open(out / "placement.json", "w"))
# peta waktu pembuka dihitung dari posisi suara nyata: awal kalimat 1/2/3 = awal shot armada/ultimatum/menolak,
# kata "menolak" = gebrakan meja (desain 16,85 dtk)
def real_of_word(k, word):
    j = next(j for j in range(starts[k], starts[k + 1]) if WN[j] == word)
    return PLACE[k][0] + (wsec[j][1] - PLACE[k][1])
WARP = [[0, 0], [PLACE[1][0] - 0.05, 3], [PLACE[2][0] - 0.05, 7], [PLACE[3][0] - 0.05, 12], [real_of_word(4, "menolak") + 0.25, 16.85], [max(18.1, real_of_word(4, "menolak") + 0.9), 18], [90, 90]]
json.dump([[round(a, 3), b] for a, b in WARP], open("src/videos/langit-3d/warp.json", "w"))
print("warp:", WARP)

# ------------------------------------------------------------------ 3. musik (skor asli)
rng = np.random.default_rng(7)


def tone(a, d, f, v, hit=False):
    t = np.arange(int(d * R)) / R
    w = np.sin(6.28318 * f * t + (9 * (1 - np.exp(-40 * t)) if hit else 0.15 * np.sin(13 * t))) + 0.28 * np.sin(12.567 * f * t)
    put(mix, a, w * (np.exp(-6 * t / d) if hit else np.sin(np.pi * t / d) ** 0.7), v)


for a, b, f in [(0, 7, 55), (7, 12, 49), (12, 17.5, 46.25), (18, 23, 55), (23, 26, 65.41), (27, 32, 73.42), (32, 37, 55), (37, 43, 58.27), (43, 50, 49), (50, 54, 55), (56, 63, 46.25), (63, 72, 36.71), (76, 79, 55), (79, 82.3, 65.41)]:
    for ratio in (1, 1.005, 1.5, 2, 2.997, 4.01):
        tone(a, b - a, f * ratio, 0.034 if ratio < 2 else 0.015)
    for k, t in enumerate(np.arange(a, b - 0.15, 0.36 if 32 <= a < 54 else 0.7)):
        tone(t, 0.5, 52, 0.13 if k % 2 == 0 else 0.06, True)
        if 23 <= a < 54 or a >= 76:
            tone(t, 0.47, f * [4, 6, 8, 9][k % 4], 0.032)
for a in [72, 72.25, 73, 73.25, 74, 74.25, 75, 75.25, 89.05]:
    tone(a, 0.65, 46, 0.22, True)
for f in [146.83, 293.66, 440, 587.33]:
    tone(82.4, 4.3, f, 0.042)
noise = rng.normal(size=len(mix))
for a, b, hz, v in [(0, 7, 580, 0.11), (18, 32, 430, 0.16), (32, 63, 950, 0.12), (63, 82, 220, 0.17), (86, 90, 440, 0.06)]:
    put(mix, a, sosfilt(butter(2, hz, fs=R, output="sos"), noise[int(a * R) : int(b * R)]), v)

# ------------------------------------------------------------------ 4. SFX sinkron aksi v3
files = {p.stem: p for p in Path("public/sfx").rglob("*.wav")}
sfxc: dict = {}


def sfx(name, times, vol=0.2, rate=1.0, dur=None):
    key = (name, rate)
    if key not in sfxc:
        sfxc[key] = read(files[name], f"asetrate={int(44100 * rate)},aresample={R}" if rate != 1 else "anull")
    x = sfxc[key]
    for a in times:
        y = x[: int(dur * R)].copy() if dur else x
        if a < 84 and a + len(y) / R > 84:  # semua mesin mati di 84 dtk: potong bersih
            y = y[: int((84 - a) * R)].copy()
            y[-200:] *= np.linspace(1, 0, 200)
        put(mix, a, y, vol)


S = {}
# 0–7 pesisir: ombak + armada lewat
S["ombak"] = ([0], 0.16)
S["angin"] = ([0, 3.5], 0.1)
S["petir_gemuruh"] = ([3.3], 0.18)
S["mesin_ngebut"] = ([1.2, 4.1], 0.12)
S["desir_cepat"] = ([2.6, 5.8], 0.17)
# 7–18 ruang komando: hologram, radar, gebrakan meja
S["hud"] = ([7, 12, 68], 0.15)
S["statis_naik"] = ([7.05, 15, 74], 0.13)
S["bip"] = ([8.6, 9.3, 10.3, 10.6, 10.9, 11.2], 0.13)
S["alarm_salah"] = ([10.35], 0.11)
S["impact_punch"] = ([16.85], 0.3)
S["hentak_bass"] = ([16.85], 0.26)
S["sub_drop"] = ([16.9, 63.1, 82.3, 89], 0.24)
S["api_percik"] = ([16.9, 68.35, 69.55, 70.75], 0.14)
# 18–27 gunung terbuka & peluncuran
S["drone_dengung"] = ([18.2], 0.12)
S["logam_mengerang"] = ([19.3, 63.3], 0.22)
S["beton_runtuh"] = ([19.5, 20.6, 59], 0.2)
S["gedebuk"] = ([20.2, 21.0, 21.7], 0.14)
S["mesin"] = ([22.6], 0.14)
S["melesat"] = ([23.6, 24.4, 25.0, 27.2, 30.1, 35, 41, 43.3, 48.3, 58, 76, 78.7], 0.2)
S["lesat"] = ([25.3, 26.1, 28.8, 31.5, 44.2, 47.9, 79.6, 81.4], 0.2)
S["swoosh"] = ([19.6, 25.25, 30.3, 32, 37, 43, 45.65, 48.2, 50, 54, 63, 72, 78.6, 81.3, 82.3, 86, 89], 0.13)
# 32–50 badai, petir, kejar-kejaran, jebakan
S["hujan_deras"] = ([32, 37, 50, 54, 58], 0.13)
S["guntur"] = ([32.3, 35.5, 41.8, 44.6], 0.17)
S["petir_retak"] = ([37.4, 39.05, 40.35, 49.05, 64.25], 0.28)
S["ledakan"] = ([32.4, 32.9, 33.5, 34.1, 34.6, 35.0, 35.4, 35.9, 36.3, 37.45, 39.1, 40.4, 49.1, 52.6, 54.3, 56.8, 60.2, 62.0, 64.4, 88.4], 0.22)
S["logam_bentur"] = ([34.6, 37.5, 39.1, 49.15], 0.12)
# 50–54 kapal: meriam, cipratan
S["debam"] = ([50.4, 51.2, 52.0, 52.8, 53.5], 0.26)
S["cipratan_besar"] = ([51.25, 51.8, 52.3, 53.1, 53.6, 88.1, 88.3, 88.5], 0.2)
S["gelombang"] = ([50], 0.17)
# 54–63 Jakarta padam + pasukan
S["listrik_sengat"] = ([55.15, 55.5, 55.85, 68.3, 70.1, 71.3], 0.17)
S["kabel_putus"] = ([55.3], 0.15)
S["api_berderak"] = ([58, 60.5], 0.15)
S["keramaian"] = ([58.2], 0.06)
S["kaca_pecah"] = ([60.25, 62.05], 0.14)
# 63–68 Titan
S["dengung"] = ([63], 0.2)
S["listrik_dengung"] = ([65.4], 0.14)
# 68–76 runtuh / mundur
S["impact_metal_heavy"] = ([68.3, 69.5, 70.7, 71.3], 0.17)
S["ui_switch"] = ([77.6], 0.2)
# 82–90 Laut Banda, mesin mati, jatuh, mata
S["uap_sapu"] = ([82.4], 0.2)
S["desis"] = ([84.0], 0.2)
S["kilau_berhasil"] = ([83.3], 0.1)
S["gong"] = ([84.0, 89.2], 0.22)
S["angin_kencang"] = ([86], 0.15)
for name, (times, v) in S.items():
    if times and name in files:
        sfx(name, times, v)
# rentetan tembakan: dibuat dari logam_bentur dipendekkan + bernada tinggi
gun = [43 + i * 0.09 for i in range(28)] + [58 + i * 0.18 for i in range(12)] + [61 + i * 0.18 for i in range(5)] + [62.6 + i * 0.18 for i in range(3)]
sfx("impact_metal_light", gun, 0.11, rate=1.6, dur=0.12)
sfx("percikan_gesek", [58.7, 59.4, 60.9, 61.6], 0.09)
# deru afterburner saat dorong tuas (77,6) + putar balik
sfx("mesin_ngebut", [77.6, 78.6], 0.18)
# mesin mati: semua bunyi pesawat padam, lalu sunyi sejenak (deru turun)
t = np.arange(int(1.4 * R)) / R
put(mix, 84.0, np.sin(6.28318 * (180 * t - 55 * t * t)) * np.exp(-2.6 * t), 0.18)

# ------------------------------------------------------------------ 5. ducking ringan + master
hop = R // 50
env = np.sqrt(np.convolve(voice**2, np.ones(hop * 20) / (hop * 20), "same"))  # jendela 0,4 dtk: ducking halus, tidak memompa
env = np.convolve(env, np.hanning(R // 3) / np.hanning(R // 3).sum(), "same")
env = env / max(1e-6, env.max())
duck = 1 - 0.32 * np.clip(env * 3, 0, 1)
music_sfx = mix - voice * (0.8 / peak)
final = music_sfx * duck + voice * (0.8 / peak)
wavfile.write(out / "mix_eleven.wav", R, np.tanh(final).astype("float32"))
lufs = lambda f: float(re.findall(r"I:\s+(-?[\d.]+) LUFS", sp.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr)[-1])
gain = -14 - lufs(out / "mix_eleven.wav")
for _ in range(2):  # dua lintasan: gain + limiter (level=false) lalu koreksi sisa
    sp.run(["ffmpeg", "-v", "error", "-y", "-i", str(out / "mix_eleven.wav"), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.76:level=false", "-ar", "48000", "-b:a", "192k", "public/audio/langit_master.mp3"], check=True)
    got = lufs("public/audio/langit_master.mp3")
    gain += -14 - got
print("loudness master:", got, "LUFS")

# ------------------------------------------------------------------ 6. amplop lip-sync (24 fps)
v = voice / peak
fr = R // 24
rms = np.array([np.sqrt(np.mean(v[i * fr : (i + 1) * fr] ** 2)) for i in range(2160)])
p90 = np.percentile(rms[rms > 0.01], 90) if (rms > 0.01).any() else 1
envj = np.clip(rms / p90, 0, 1)
json.dump([round(float(e), 3) for e in envj], open("src/videos/langit-3d/envelope.json", "w"))
print("selesai: public/audio/langit_master.mp3, captions.json, envelope.json")
