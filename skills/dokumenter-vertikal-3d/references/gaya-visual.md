# Gaya visual dan daftar periksa

## Arah gaya
Diorama miniatur sinematik: geometri sederhana tapi padat detail (garis genteng, jendela, tiang listrik, kabel), warna per-vertex hangat, bayangan lembut, kabut atmosfer, depth of field, bloom, grain film. Material "pahlawan" (lumpur, air, api) dibuat paling mewah lewat shader; sisanya cukup `MeshStandardMaterial`.

Tipografi: Fraunces (serif) untuk judul, angka, nama tempat; Inter tebal untuk narasi dan label. Aksen kuning tembaga `#f0b45a`, merah `#ff7a55` untuk sisi lawan/gempa, teks `#f6efe2`.

## Kesalahan yang sudah ditemui (cek setiap putaran)
| Gejala di frame | Penyebab | Perbaikan |
|---|---|---|
| Shader gagal: `'uT' undeclared` | `SKYFN`/`NOISE` dipakai sebelum `uniform float uT;` dideklarasikan | deklarasikan uniform SEBELUM menyisipkan potongan GLSL |
| Uap jadi kabut putih menutup layar | opasitas & warna terang terlalu tinggi | alpha kolom ≤ 0,40, kabut tipis ≤ 0,09, warna sisi terang ≤ horizon·0,5 + matahari·0,5 |
| Lumpur tampak seperti air raksa/abu-abu | pantulan langit terlalu kuat | kalikan pantulan dengan `vec3(.74,.64,.54)`, fresnel ≤ 0,82 |
| Gumpalan semburan putih mengilap | sama, di partikel | pantulan × `vec3(.40,.31,.23)`, spekular kecil, warna dasar × 0,74 |
| Gumpalan seperti kelereng | ukuran terlalu besar dan bulat | ukuran 0,03–0,2, regangkan searah kecepatan (×2,6), jumlah 2.800 |
| Lumpur sudah setinggi atap saat warga baru mengungsi | kurva tinggi naik terlalu cepat | samakan tinggi dengan cerita: lutut (0,7 m) saat "masuk ke halaman" |
| Pohon menembus menara bor / subjek terhalang | pohon acak di dekat subjek | perluas zona bebas pohon di sekitar setiap `PLACES` |
| Label penampang bertumpuk dengan teks narasi | posisi label ke bawah | arahkan label ke atas, beri kotak gelap semi-transparan di belakangnya |
| Kamera di shot "Jalan" melihat atap saja | target terlalu tinggi | target di ketinggian 0,5 m, kamera 12–15 m, FOV 40 |
| Gambar penampang terlalu besar/terpotong | kamera terlalu dekat | mundurkan kamera sampai diorama + judul muat |

## Daftar periksa contact sheet
- Subjek shot mengisi frame dan tidak terhalang.
- Teks tidak menimpa wajah subjek; judul atas dan narasi bawah tidak bertabrakan.
- Kejadian visual muncul di kata yang menyebutnya (bandingkan detik frame dengan `PHRASES`).
- Tidak ada frame hitam/putih total di luar fade yang disengaja.
- Warna antar-babak berbeda jelas tapi tetap satu palet.
- Penutup: dunia tetap kelihatan di bawah teks akhir.

## Performa
Tanpa GPU (SwiftShader) 1080×1920: 0,3–1,5 dtk/frame MSAA 0, 1,6–2,8 dtk MSAA 2. Di laptop dengan GPU biasa, ekspor di browser kira-kira real-time sampai 3× lebih lambat.
