# Dokumenter Vertikal 3D (Three.js)

Skill Claude Code untuk membuat **motion graphic dokumenter vertikal 1080×1920** di Three.js — satu file HTML yang bisa diputar dan diekspor ke MP4 bersuara langsung dari browser.

Hasil akhirnya: film dokumenter 9:16 (Reels/TikTok/Shorts) dengan satu dunia 3D yang berubah sepanjang cerita, narasi VO bahasa Indonesia yang dikunci per kata, kamera sinematik, shader material, dan teks narasi bertiming.

## Isi repo

```
.claude-plugin/plugin.json          # manifest plugin
skills/dokumenter-vertikal-3d/
  SKILL.md                          # instruksi & alur kerja skill
  references/
    arsitektur.md                   # struktur file, renderAt(t), ekspor
    gaya-visual.md                  # kamera, cahaya, shader, grading
    naskah-dan-narasi.md            # riset, naskah, VO, timestamp per kata
  scripts/
    build.py                        # gabung src/*.js menjadi satu HTML
    render.py                       # render frame / ekspor
    shot.py                         # cek komposisi per shot
    words_to_script.py              # timestamp kata -> script.js
  examples/lapindo/src/             # contoh lengkap: Lumpur Lapindo, Porong
    world.js  main.js  fx.js  overlay.js  script.js  shared.js
```

## Cara pakai

Repo ini adalah plugin/skill Claude Code. Pasang foldernya sebagai plugin, lalu minta:

> Buat video dokumenter 3D tentang [TOPIK] di [LOKASI]

Skill akan selalu mulai dari contoh `examples/lapindo/`, menyalin foldernya, lalu mengganti dunia, naskah, dan shot sesuai topik.

## Prinsip utama

1. **Satu dunia, satu tempat** — set 3D yang sama berubah sepanjang film, bukan ganti set per adegan.
2. **Suara dulu, gambar menyusul** — VO dan timestamp per kata ditentukan sebelum shot.
3. **Deterministik dari `t`** — `renderAt(t)` menggambar frame tanpa state, sehingga seek, preview, dan ekspor identik.
4. **Subjek besar** — objek utama mengisi 40–70% frame vertikal.
5. **Faktual dan berimbang** — riset dulu, sajikan dua sisi bila diperdebatkan, tutup dengan "Visualisasi ilustratif".

## Contoh

`examples/lapindo/` — Lumpur Lapindo, Porong: sawah dan kampung yang perlahan tertelan lumpur, lengkap dengan shader lumpur basah, gelembung, uap, dan kamera sinematik.

---

Visualisasi ilustratif, bukan rekonstruksi berskala.
