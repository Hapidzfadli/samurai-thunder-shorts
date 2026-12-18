#!/usr/bin/env python3
"""QA otomatis MP4 final — STANDAR 13 Des 2026 (dipanggil otomatis oleh colab_render.sh).

Pakai:  python3 scripts/qa/qa_video.py <video.mp4> [--format komedi|panduan|misteri|panjang]
                                       [--pratinjau] [--tanpa-durasi] [--keluar DIR]

GALAT (QA_GAGAL, kode 1):
  - resolusi bukan 1080x1920 (atau 1920x1080 untuk --format panjang), fps bukan 30
  - ukuran >= 100 MB
  - loudness di luar -14 ±0,5 LUFS, atau true peak > -1,0 dBTP
  - "layar polos": >= 4 frame berturut-turut nyaris satu warna di 62% atas layar
    (kamera di dalam dinding / benda / terlalu dekat permukaan)
PERINGATAN (tetap QA_LOLOS):
  - durasi di luar target format (standar-cerita.md)
  - kedip: lonjakan kecerahan yang berbalik dalam <= 5 frame (bukan potongan biasa)
  - GAYA v2 (18 Des 2026, acuan ricksclip; gaya-sinematik.md §12): rerata saturasi SATAVG
    < 13 (pucat; acuan 15,6-19,2), rerata kecerahan YAVG < 100 atau > 150 (acuan 108-145),
    potongan kamera (scdet > 12) lebih dari 5 per 60 dtk (acuan 1-5 per video)
Keluaran di DIR (bawaan <video>_qa/): lembar.jpg (1 frame/dtk, bernomor frame),
curiga.jpg (frame yang ditandai, sebelum/sesudah), laporan.txt. Mode --pratinjau
(render skala kecil) hanya memeriksa gambar: tanpa resolusi/ukuran/loudness.
"""
import json
import os
import re
import subprocess
import sys

TARGET = {"komedi": (60, 65), "panduan": (85, 95), "misteri": (95, 100), "panjang": (180, 720)}
POLOS_RENTANG = 22     # selisih persentil 90-10 luma (0-255) di bawah ini = nyaris satu warna
POLOS_MIN_FRAME = 4    # >= 4 frame: peringatan
POLOS_GAGAL = 12       # >= 12 frame (0,4 dtk): galat
NETRAL = 14            # |U-128|,|V-128| di bawah ini = warna netral (abu/krem/putih: dinding), bukan langit
KEDIP = 12             # lonjakan YAVG per frame
SAT_MIN, Y_MIN, Y_MAX, POTONG_PER_MENIT = 13.0, 100.0, 150.0, 5  # gaya v2
FONT = next((f for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                         "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"] if os.path.exists(f)), None)


def run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True)


def rentang(fs: list[int]) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    for f in fs:
        if out and f == out[-1][1] + 1:
            out[-1] = (out[-1][0], f)
        else:
            out.append((f, f))
    return out


def main() -> int:
    a = sys.argv[1:]
    if not a:
        print(__doc__); return 2
    vid = a[0]
    fmt = a[a.index("--format") + 1] if "--format" in a else None
    prat = "--pratinjau" in a
    tanpa_dur = "--tanpa-durasi" in a or prat
    out = a[a.index("--keluar") + 1] if "--keluar" in a else re.sub(r"\.mp4$", "", vid) + "_qa"
    os.makedirs(out, exist_ok=True)
    galat: list[str] = []
    awas: list[str] = []
    info: list[str] = []

    # 1. format berkas
    pr = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_type,width,height,r_frame_rate",
                         "-of", "json", vid]).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    ada_audio = any(s["codec_type"] == "audio" for s in pr["streams"])
    dur, size = float(pr["format"]["duration"]), int(pr["format"]["size"])
    num, den = map(int, v["r_frame_rate"].split("/"))
    fps = num / den
    info.append(f"{v['width']}x{v['height']} {fps:g} fps, {dur:.1f} dtk, {size / 1e6:.1f} MB, audio {'ada' if ada_audio else 'TIDAK ADA'}")
    if abs(fps - 30) > 0.01:
        galat.append(f"fps {fps:g}, harus 30")
    if not prat:
        want = (1920, 1080) if fmt == "panjang" else (1080, 1920)
        if (v["width"], v["height"]) != want:
            galat.append(f"resolusi {v['width']}x{v['height']}, harus {want[0]}x{want[1]}")
        if size >= 100e6:
            galat.append(f"ukuran {size / 1e6:.1f} MB >= 100 MB")
    if fmt and not tanpa_dur:
        lo, hi = TARGET[fmt]
        if not lo <= dur <= hi:
            awas.append(f"durasi {dur:.1f} dtk di luar target {fmt} {lo}-{hi} dtk")

    # 2. loudness
    if not prat:
        if not ada_audio:
            galat.append("tidak ada trek audio")
        else:
            e = run(["ffmpeg", "-nostats", "-i", vid, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
            I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
            tp = float(re.findall(r"Peak:\s+(-?[\d.inf]+) dBFS", e)[-1])
            info.append(f"loudness {I:.1f} LUFS, true peak {tp:.1f} dBTP")
            if abs(I + 14) > 0.5:
                galat.append(f"loudness {I:.1f} LUFS, harus -14 ±0,5 (cek alimiter level=false / loudnorm)")
            if tp > -1.0:
                galat.append(f"true peak {tp:.1f} dBTP > -1,0")

    # 3. statistik gambar per frame (62% atas: bebas subtitle)
    st = run(["ffmpeg", "-nostats", "-i", vid, "-vf", "crop=iw:ih*0.62:0:0,scale=270:-2,signalstats,metadata=print:file=-", "-an", "-f", "null", "-"]).stdout
    Y, LO, HI, U, V = [], [], [], [], []
    for k, val in re.findall(r"lavfi\.signalstats\.(YAVG|YLOW|YHIGH|UAVG|VAVG)=([\d.]+)", st):
        {"YAVG": Y, "YLOW": LO, "YHIGH": HI, "UAVG": U, "VAVG": V}[k].append(float(val))
    n = min(len(Y), len(LO), len(HI), len(U), len(V))
    polos = [i for i in range(n) if HI[i] - LO[i] < POLOS_RENTANG and abs(U[i] - 128) < NETRAL and abs(V[i] - 128) < NETRAL]
    curiga: list[int] = []
    for a0, b0 in rentang(polos):
        if b0 - a0 + 1 >= POLOS_MIN_FRAME:
            (galat if b0 - a0 + 1 >= POLOS_GAGAL else awas).append(f"layar polos netral frame {a0}-{b0} ({(b0 - a0 + 1) / 30:.1f} dtk): kamera di dalam/terlalu dekat dinding/benda?")
            curiga += [max(0, a0 - 3), a0, (a0 + b0) // 2, b0]
    d = [0.0] + [Y[i] - Y[i - 1] for i in range(1, n)]
    potongan, kedip = [], []
    for i in range(1, n):
        if abs(d[i]) > KEDIP:
            balik = [j for j in range(i + 1, min(n, i + 6)) if abs(d[j]) > KEDIP * 0.8 and d[j] * d[i] < 0]
            (kedip if balik else potongan).append(i)
    for a0, b0 in rentang(kedip):
        awas.append(f"kedip kecerahan frame {a0}-{b0}")
        curiga += [max(0, a0 - 2), a0, b0 + 2]
    info.append(f"{n} frame dianalisis; {len(potongan)} lonjakan satu arah (potongan wajar); rentang luma terkecil {min(HI[i] - LO[i] for i in range(n)):.0f}")

    # 3b. gaya v2: saturasi/kecerahan bingkai penuh + jumlah potongan kamera (sama dengan cara ukur acuan)
    g = run(["ffmpeg", "-nostats", "-i", vid, "-vf", "fps=2,scale=270:-2,signalstats,metadata=print:file=-", "-an", "-f", "null", "-"]).stdout
    sat = [float(x) for x in re.findall(r"lavfi\.signalstats\.SATAVG=([\d.]+)", g)]
    yv = [float(x) for x in re.findall(r"lavfi\.signalstats\.YAVG=([\d.]+)", g)]
    sc = run(["ffmpeg", "-nostats", "-i", vid, "-vf", "scale=270:-2,scdet=t=12,metadata=print:file=-", "-an", "-f", "null", "-"]).stdout
    potong = len(re.findall(r"lavfi\.scd\.time=", sc))
    if sat and yv:
        ms, my = sum(sat) / len(sat), sum(yv) / len(yv)
        info.append(f"gaya v2: saturasi {ms:.1f} (acuan 15,6-19,2), kecerahan {my:.1f} (acuan 108-145), potongan {potong}")
        if ms < SAT_MIN:
            awas.append(f"warna pucat: saturasi rata-rata {ms:.1f} < {SAT_MIN:g} (naikkan grade/ink saturation, langit biru, properti berwarna)")
        if not Y_MIN <= my <= Y_MAX:
            awas.append(f"kecerahan rata-rata {my:.1f} di luar {Y_MIN:g}-{Y_MAX:g} (exposure / cahaya isi)")
        if potong > max(5, POTONG_PER_MENIT * dur / 60):
            awas.append(f"{potong} potongan kamera > {POTONG_PER_MENIT}/menit: ganti dengan kamera ikut-subjek / transisi lewat benda")

    # 4. lembar kontak bernomor + frame curiga (nomor frame asli ditulis sebelum fps/select)
    lab = (f"drawtext=fontfile={FONT}:text='%{{n}}':x=8:y=8:fontsize=26:fontcolor=yellow:box=1:boxcolor=black@0.6," if FONT else "")
    kol = 10
    baris = max(1, -(-int(dur) // kol))
    run(["ffmpeg", "-y", "-v", "error", "-i", vid, "-vf", f"scale=216:-2,{lab}fps=1,tile={kol}x{baris}", "-frames:v", "1", f"{out}/lembar.jpg"])
    pilih = sorted(set(curiga))[:40]
    if pilih:
        sel = "+".join(f"eq(n\\,{f})" for f in pilih)
        run(["ffmpeg", "-y", "-v", "error", "-i", vid, "-vf", f"scale=216:-2,{lab}select='{sel}',tile={min(len(pilih), 8)}x{-(-len(pilih) // 8)}",
             "-frames:v", "1", f"{out}/curiga.jpg"])

    lap = [f"QA {os.path.basename(vid)}", *("  " + x for x in info),
           *("  ✗ " + g for g in galat), *("  ! " + w for w in awas),
           f"  lembar kontak: {out}/lembar.jpg (angka kuning = nomor frame)" + (f"; frame curiga: {out}/curiga.jpg" if curiga else ""),
           "QA_GAGAL" if galat else "QA_LOLOS"]
    open(f"{out}/laporan.txt", "w").write("\n".join(lap) + "\n")
    print("\n".join(lap))
    return 1 if galat else 0


if __name__ == "__main__":
    sys.exit(main())
