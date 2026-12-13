# Naskah dan narasi

## Contoh naskah (Lumpur Lapindo, 68,9 detik, 150 kata)
> Porong, Sidoarjo. Sawah hijau, kampung yang rapat, anak-anak berangkat sekolah. Kereta melintas, seperti hari-hari biasa.
> Di dekat permukiman, berdiri sebuah menara bor. Sumur eksplorasi gas Banjar Panji Satu, milik Lapindo Brantas.
> Dua puluh sembilan Mei, dua ribu enam. Di tengah sawah, tak jauh dari sumur itu, tanah menyemburkan lumpur panas.
> Mula-mula hanya menggenangi sawah. Tetapi ia tidak berhenti. Pada puncaknya, sekitar seratus delapan puluh ribu meter kubik keluar setiap hari.
> Lumpur masuk ke halaman, lalu ke dalam rumah. Warga pergi, membawa apa yang masih bisa dibawa.
> Sekolah. Pabrik. Tempat ibadah. Jalan. Satu demi satu, hilang.
> Tanggul ditinggikan, lagi dan lagi. Rel dan jalan raya bertahan di tepinya.
> Penyebabnya diperdebatkan. Banyak ilmuwan menunjuk pengeboran. Pihak lain, termasuk perusahaan, menunjuk gempa Yogyakarta, dua hari sebelumnya.
> Belasan desa tenggelam. Puluhan ribu orang kehilangan rumah.
> Dua puluh tahun kemudian, lumpur itu masih keluar. Dan Porong yang lama, ada di bawahnya.

## Aturan menulis untuk TTS
- Tulis angka dan tanggal sebagai kata ("dua ribu enam", "seratus delapan puluh ribu"), dan nama dengan angka juga ("Banjar Panji Satu"). Di layar tetap tampil sebagai angka.
- Koma = jeda pendek, titik = jeda panjang. Paragraf kosong memberi napas antar-babak.
- Hindari singkatan dan tanda kurung.
- Satu tag arah di awal cukup: `[calm, serious documentary narrator]`. Tag ikut terbaca di transkrip sebagai kata pertama; `words_to_script.py` membuangnya.
- ±150 kata ≈ 68 detik dengan suara narator tenang.

## Durasi film
`DURATION = VO_OFFSET + durasi_vo + 6` (1,2 dtk napas pembuka; 6 dtk untuk kartu penutup dan fade).

## Pemetaan kata → visual (contoh)
| Kata | Visual |
|---|---|
| "Kereta melintas" | potongan ke rel, kereta lewat dekat kamera |
| "menara bor" | kamera crane naik menyusuri menara |
| "Dua puluh sembilan Mei" | tanggal besar, mood berubah senja |
| "menyemburkan" | gempa kamera, semburan mulai di kata ini |
| "seratus delapan puluh ribu" | angka berjalan |
| "Sekolah. Pabrik. Tempat ibadah. Jalan." | empat potongan 0,8–1 dtk, bangunan miring tenggelam |
| "Penyebabnya diperdebatkan" | pindah ke diorama penampang |
| "pengeboran" / "gempa" | label & cahaya muncul di masing-masing |
| "ada di bawahnya" | garis jejak kampung menyala di bawah permukaan |
