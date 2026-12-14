---
name: dokumenter-vertikal-3d
description: Membuat motion graphic dokumenter vertikal 1080×1920 di Three.js (satu file HTML) tentang suatu tempat atau peristiwa, dengan narasi VO yang dikunci per kata, kamera sinematik, dan efek shader. Pakai saat diminta video dokumenter 3D, explainer bencana/sejarah untuk Reels/TikTok/Shorts, atau "seperti video Lumpur Lapindo".
---

# Dokumenter Vertikal 3D (Three.js)

Satu file HTML yang memutar film dokumenter 9:16, bisa diekspor ke MP4 1080×1920 bersuara langsung dari browser. Contoh lengkap yang sudah jadi ada di `examples/lapindo/` (Lumpur Lapindo, Porong). **Selalu mulai dari contoh itu**, jangan menulis dari nol: salin foldernya, lalu ganti dunia, naskah, dan shot.

## Prinsip yang membuat hasilnya konsisten

1. **Satu dunia, satu tempat.** Bangun SATU set 3D yang tetap sepanjang film. Ceritanya adalah perubahan tempat itu dari waktu ke waktu (ditelan lumpur, banjir, terbakar, dibangun). Jangan ganti set per adegan, kecuali satu sisipan diorama (misalnya penampang bawah tanah) di posisi Y terpisah.
2. **Suara dulu, gambar menyusul.** Tulis naskah, buat VO, ambil timestamp per kata, BARU tentukan shot. Setiap potongan kamera jatuh di awal kalimat; setiap kejadian visual jatuh tepat di kata yang menyebutnya.
3. **Semua deterministik dari `t`.** `renderAt(t)` menggambar frame detik ke-t tanpa keadaan tersimpan: tidak ada `Math.random()` saat render, tidak ada delta waktu. Acak hanya lewat `rng(seed)` saat membangun dunia. Inilah yang membuat seek, pratinjau, dan ekspor identik.
4. **Subjek besar.** Di layar vertikal, objek utama shot mengisi 40–70% frame. Hindari wide shot kecuali untuk skala (pembuka, dampak, penutup).
5. **Teks dibaca, bukan dihias.** Teks narasi di sepertiga bawah dengan kata aktif menyala; satu angka/judul besar per momen di sepertiga atas. Area tengah untuk gambar.
6. **Faktual dan berimbang.** Cari fakta dengan web search sebelum menulis naskah. Angka disebut "sekitar/±" bila sumbernya beragam. Klaim yang diperdebatkan disajikan dua sisi. Tutup dengan catatan "Visualisasi ilustratif, bukan rekonstruksi berskala."

## Alur kerja

### 1. Riset dan naskah
- Web search untuk: tanggal, lokasi, penyebab (dan perdebatannya), angka dampak, kondisi terkini. Catat sumbernya untuk disampaikan ke pengguna.
- Tulis naskah VO bahasa pengguna, 55–75 detik (±150 kata). Struktur yang terbukti jalan: **sebelum** (tempat normal, 15%) → **pemicu** (10%) → **meluas** (25%) → **yang hilang** (daftar pendek, 10%) → **respons** (10%) → **penyebab/konteks** (15%) → **dampak angka** (5%) → **hari ini + kalimat penutup** (10%).
- Kalimat pendek. Daftar satu kata per kalimat ("Sekolah. Pabrik. Tempat ibadah.") memberi ritme potongan cepat.
- Detail lain: `references/naskah-dan-narasi.md`.

### 2. Narasi (ElevenLabs atau MP3 pengguna)
- ElevenLabs: `creative_list_voices` dengan `languages` bahasa naskah dan `search="documentary narrator"`; pilih suara dalam dan tenang (contoh Lapindo: "Jarwo"). `creative_generate_speech` dengan `model_id: eleven_v4`, `generations_count: 1`, tag arah di awal: `[calm, serious documentary narrator]`. Cek kredit dulu dengan `account_get_usage`.
- Timestamp: `creative_transcribe_audio` dengan `connect_from` node speech tadi → ambil array `words`. Simpan sebagai `words.json`, lalu `python3 scripts/words_to_script.py words.json 1.2 <durasi_vo+7> > src/script.js`.
- File audio dari elevenlabsusercontent.com biasanya diblokir dari sandbox: minta pengguna mengunduh MP3 dan melampirkannya. Setelah datang, cocokkan jeda dengan transkrip:
  `ffmpeg -i vo.mp3 -af silencedetect=noise=-38dB:d=0.25 -f null - 2>&1 | grep silence_end` — akhir jeda harus jatuh di awal kalimat transkrip (selisih < 0,1 dtk).

### 3. Bangun dunia
Salin `examples/lapindo/` ke folder kerja, `npm i three@0.170.0 esbuild mp4-muxer@5 @fontsource/fraunces @fontsource/inter`. Lalu ganti, berurutan:
- `src/world.js` — set 3D tempat Anda. Pertahankan polanya: geometri digabung (`mergeGeometries`), warna per-vertex lewat `paint()`, objek berulang pakai `InstancedMesh`, semua material lewat `mudStain()` agar ikut ternoda. `W.update(t, state)` menggerakkan orang, kendaraan, benda yang tenggelam.
- `src/shared.js` — `MUDFIELD` adalah bentuk genangan (fungsi jarak + noise, dibatasi tanggul). Ganti untuk air banjir, abu, api, dsb.
- `src/fx.js` — shader permukaan (lumpur basah: fresnel, gelembung, kerak retak), uap, partikel semburan, garis "jejak" kampung, diorama penampang. Ubah warna/sifat untuk material lain.
- `src/main.js` — kurva keadaan (`mudR`, `mudL`, `levee`...), `MOOD` (cahaya per babak), dan `SHOTS`. Lihat `references/arsitektur.md`.
- `src/overlay.js` — judul, tag tempat, angka besar, label penampang, teks narasi.

### 4. Shot list dari timestamp
Format: `[mulai_vo, posA, posB, targetA, targetB, fovA, fovB, goyang]`, detik relatif awal narasi. Kamera bergerak A→B selama shot (ease), dengan goyang handheld halus. Aturan: 2,5–8 dtk per shot; daftar cepat boleh 0,8–1 dtk; selalu ada gerak (push-in, crane, orbit, truck), tidak pernah diam; potongan bertanda fade singkat ke gelap (sudah ada di `fade`).

### 5. Periksa frame, lalu perbaiki
`python3 scripts/build.py <proyek> "<Judul>"` lalu `python3 scripts/shot.py "<Judul>.html" r1 0.4 <detik...>` dan buat contact sheet. Lihat 8–16 frame di momen terpadat (pembuka, pemicu, puncak, penampang, penutup). Kesalahan yang sering muncul ada di `references/gaya-visual.md` — cek daftarnya setiap putaran. Tulis frame putaran berikutnya ke folder baru (r2, r3), jangan hapus folder lama.

### 6. Tanam narasi dan serahkan
`python3 scripts/build.py <proyek> "<Judul>" vo.mp3` menanam MP3 (base64) sehingga tombol Putar langsung bersuara dan Ekspor MP4 menyertakan audio. Uji ekspor singkat: buka dengan `?scale=0.25&limit=2&msaa=0`, klik ekspor lewat Playwright, `ffprobe` hasilnya.
Serahkan file HTML. Bilang: buka di Chrome/Edge komputer → Ekspor MP4 1080×1920. Render di server (`scripts/render.py`) hanya bila diminta, dan sebutkan dulu bahwa tanpa GPU makan 1,5–2,5 jam.

## Yang harus disampaikan ke pengguna
- Sumber setiap angka, dan klaim mana yang diperdebatkan.
- Apa yang sudah dicek (frame diam) dan yang belum (gerak penuh, pelafalan nama tempat di VO).
- Gaya diorama miniatur sinematik, bukan fotorealistis; jarak dan skala dipadatkan.
- Paket ElevenLabs gratis: cek syarat atribusi dan komersial.

## Mode Dokumenter Multi-Topik

Gunakan sistem ini untuk membuat berbagai jenis dokumenter, bukan hanya Lumpur Lapindo.

### Kategori Dokumenter
- Sejarah dan peradaban.
- Sains dan teknologi.
- Ekonomi dan bisnis.
- Alam dan lingkungan.
- Geografi dan budaya.
- Misteri dan penemuan.
- Tokoh dan biografi.
- Bencana dan peristiwa dunia.

### Pemilihan Visual Otomatis
- Analisis topik sebelum membangun dunia 3D.
- Pilih lingkungan, objek, dan atmosfer sesuai topik.
- Jangan menggunakan aset Lumpur Lapindo untuk semua topik.
- Pertahankan konsistensi visual dan kesinambungan adegan.
- Gunakan beberapa lingkungan jika cerita membutuhkannya.

### Integrasi Referensi
- Baca references/naskah-dan-narasi.md.
- Terapkan aturan naskah dan narasi universal.
- Pertahankan sinkronisasi narasi, timestamp, dan visual.
- Pastikan fakta dan sumber dapat diperiksa.
- Jangan mengarang data atau peristiwa sejarah.

### Pengaturan Pengguna
Izinkan pengguna menentukan:
- Topik dokumenter.
- Durasi video.
- Bahasa narasi.
- Karakter suara.
- Gaya visual.
- Format video.

Jika pengaturan tidak diberikan, gunakan standar proyek.

