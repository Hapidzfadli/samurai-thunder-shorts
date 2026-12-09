# Prompt Gemini — Sprite "Sumur Lilin" (Raka & Pak Karso)

Aturan: `rules/sprite-2d.md`. Kerjakan dua tahap. Simpan hasil sebagai PNG transparan dengan nama persis seperti
judul tiap butir (mis. `raka_jalan.png`), lalu unggah ke sesi ini.

---

## TAHAP 1 — Lembar referensi tokoh (2 gambar)

Lampirkan: `ref-dimas.png` + `ref-pak-rt.png` (hanya sebagai acuan GAYA, bukan wajah/pakaian).

```
Using the attached images ONLY as a style reference (same thick black ink outlines, soft cel-shading,
warm cartoon look, full body, proportions about 3.5 heads tall), design TWO NEW Indonesian village characters.
Make one character reference sheet per character: 5 full-body poses in one row (standing front,
walking side facing right, running side facing right, scared/shocked front, talking with a hand gesture),
same scale, feet on one baseline, generous spacing, transparent background, no ground shadow, no text,
no numbers, no frame.

1) "ref-raka": RAKA, a young well-digger from the city, about 24 years old, lean and athletic, tan skin,
short messy black hair with an undercut, cocky grin. Wears a faded mustard-yellow t-shirt with a small
dirt stain, rolled-up olive cargo pants, black rubber boots, a small white towel draped around his neck,
a cheap digital watch. Clearly different from the attached boy in a hoodie.

2) "ref-karso": PAK KARSO, a calm village elder and well-keeper, about 65 years old, thin and slightly
stooped, dark weathered skin, short grey hair, thin grey mustache, kind but serious eyes with wrinkles.
Wears a brown batik head cloth (udeng / ikat kepala) tied on his head, a loose long-sleeve faded grey-blue
shirt with rolled sleeves, black loose traditional trousers (celana pangsi), a coiled thick rope hanging on
his shoulder, and simple rubber sandals. Clearly different from the attached man with a black peci.
```

Setelah dua gambar referensi jadi, kirim dulu ke saya untuk dicek (skala, keterbacaan wajah) sebelum tahap 2.

---

## TAHAP 2 — Lembar gerakan 8 frame (gabung jadi satu prompt)

Lampirkan: `ref-raka.png` + `ref-karso.png` (hasil tahap 1) + `contoh-format-8-frame.png`.

```
Create the following sprite sheets for the attached characters RAKA and PAK KARSO. Keep the faces, clothes,
colors, thick ink outlines and cel-shading EXACTLY the same as the attached reference sheets.
Every image follows the attached 8-frame format: ONE motion per image = ONE single row of 8 frames,
full body, identical scale in every frame, feet on one baseline, generous spacing between frames,
transparent background, NO ground shadow, NO text, NO numbers, NO frame borders, NO motion lines.
Side motions always face RIGHT. Props (candle, rope, plank) are drawn in the character's hands only
where stated. Make each image separately, in this order:

RAKA
1. raka_putar — standing turnaround, 8 views: front, 3/4 front-right, right, 3/4 back-right, back,
   3/4 back-left, left, 3/4 front-left.
2. raka_jalan — walk cycle, side view facing right, relaxed confident walk.
3. raka_jalan_depan — walk cycle walking TOWARD the camera.
4. raka_jalan_belakang — walk cycle walking AWAY from the camera (we see his back).
5. raka_tertawa — standing, laughing very loudly, head thrown back, one hand on belly, the other hand
   pointing down to the right (at a well), body bouncing with laughter (8-frame loop).
6. raka_buka_papan — side view facing right: bending down, gripping a heavy wooden plank with both hands,
   pulling and sliding it off toward himself, then tossing it aside (draw the plank in his hands).
7. raka_turun_tali — climbing DOWN a vertical rope hand under hand, seen from the front, legs wrapped
   around the rope, cautious face (draw only the rope segment he holds, vertical, centered).
8. raka_lemas — hanging on the vertical rope with one hand, other hand on his throat, head heavy and
   drooping, eyes half closed, gasping with short breaths, slowly slumping (front view, rope centered).
9. raka_ditarik — limp, being pulled UP: rope tied around his chest, arms and legs dangling, eyes
   closed, swinging slightly (front view, rope going straight up from the chest).
10. raka_batuk — sitting on the ground, leaning forward, coughing hard, one hand on chest, the other
   hand on the ground, sweaty, shocked eyes (side view facing right).
11. raka_turunkan_lilin — kneeling at the edge of a well (do NOT draw the well), serious focused face,
   lowering a thin string hand over hand; the string hangs straight down in front of him and leaves the
   bottom of the frame (do NOT draw the candle, side view facing right).
12. raka_bingung — standing, scratching his head, worried face, looking at an empty wallet in his other hand.

PAK KARSO
13. karso_putar — standing turnaround, 8 views (same order as raka_putar).
14. karso_jalan — walk cycle, side view facing right, slow calm elderly walk.
15. karso_jalan_depan — walk cycle walking TOWARD the camera.
16. karso_jalan_belakang — walk cycle walking AWAY from the camera.
17. karso_turunkan_lilin — standing at the edge of a well (do NOT draw the well), slightly bent, calmly
   lowering a long thin string hand over hand; the string hangs straight down in front of him and leaves
   the bottom of the frame (do NOT draw the candle, side view facing right).
18. karso_tutup_papan — side view facing right: carrying a long wooden plank, then laying it down flat in
   front of him, pressing it with both hands; serious face.
19. karso_tarik_tali — side view facing right: leaning far back, pulling a rope with all his strength,
   heels dug in, straining face (the rope goes off to the right side of the frame).
20. karso_bicara — standing, speaking calmly and quietly, one hand slightly raised, wise gentle look,
   small mouth movements (8-frame talking loop, front 3/4 view).
21. karso_naik_tali — climbing UP out of a vertical rope, seen from the front, calm face, wet hands
   (rope segment vertical, centered).
```

Bila Gemini berhenti di tengah, lanjutkan dengan: *"Continue with item N to 21, same rules."*

### Yang dibuat kode (tidak perlu digambar)
Sumur batu, papan penutup di tanah, lilin & nyala api (miring, mengecil, padam, asap), tali katrol, kodok,
gas CO₂ tak terlihat (visual kabut hijau-abu tipis untuk penjelasan), versi basah/keringat, uang/kalender gag.
