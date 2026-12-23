# DESIGN.md - Lab Jaringan 3D (Scroll Interaktif + Mode Siang & Malam)

## Design Read
Website pembelajaran interaktif 3D berbasis scroll untuk siswa SMK jurusan jaringan komputer, menampilkan satu ruang lab jaringan terpadu dengan detail perangkat mirip fisik aslinya, pilihan suasana Mode Siang dan Mode Malam, serta simulasi jalur ping.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 3

## Identitas & Alasan Keputusan (R-31)
- **Satu ruang lab terpadu berbasis scroll (R-05, scroll-3d-web):** Satu kanvas WebGL fixed di belakang alur bagian yang digulir dengan GSAP ScrollTrigger (`scrub: 1`). Setiap bagian membawa kamera langsung ke depan panel perangkat nyata di dalam ruang lab yang sama, dengan teks konfigurasi di sisi berseberangan (dan perangkat di atas, teks di bawah pada layar 360px).
- **Mode Siang & Mode Malam penuh (R-21, R-25, R-34):**
  - **Mode Siang (terang):** Permukaan `#F6F5F1`, garis `#D4D8DC`, teks `#181C20` (15.70:1), teks sekunder `#434D56` (7.91:1), aksen `#0F5F6E` (tombol putih 7.29:1), aksen teks `#0B5360` (7.95:1), kode CLI `#141920` / `#E6EDF3` (14.94:1). Ruang 3D memakai cahaya siang alami dari jendela besar.
  - **Mode Malam (gelap):** Permukaan `#10161E`, garis `#283445`, teks `#EFF4F8` (16.41:1), teks sekunder `#B0C0D0` (9.78:1), aksen tombol `#0E7490` / hover `#0B5E75` (5.36:1+), aksen teks `#67D4EB` (10.55:1), kode CLI `#0A0E14` / `#E6EDF3` (16.37:1), peringatan `#FCD34D` di `#2D1E0B` (11.18:1), sukses `#86EFAC` di `#0D2818` (11.21:1). Ruang 3D beralih ke lab malam dengan lampu aksen lembut sehingga LED port, cincin biru UniFi AP, LCD trafik CCR, dan paket data tampil kontras.
- **Tipografi (R-06):** `Plus Jakarta Sans` untuk kalimat pembelajaran bahasa Indonesia yang jelas; `IBM Plex Mono` khusus alamat IP, port, dan perintah CLI.
- **Panel teks tanpa kartu berlapis (R-12, R-14):** Setiap section scroll menampilkan teks langsung pada bidang tunggal terstruktur dengan pemisah garis tipis dan blok kode CLI beserta tombol Salin, bukan susunan kartu seragam.
- **Performa 60 FPS:** Model 3D prosedural + tekstur panel resolusi tinggi ber-draw-call rendah, `devicePixelRatio` maksimal 2, shadow map statis sekali render (`autoUpdate = false`), dan bloom tipis berbiaya rendah khusus LED.
- **Gerakan (MOTION 3, R-19, R-39):** Koreografi kamera scroll GSAP terhubung langsung ke posisi gulir, kedip LED & paket data dengan tombol jeda animasi, serta kepatuhan penuh pada `prefers-reduced-motion: reduce`.
