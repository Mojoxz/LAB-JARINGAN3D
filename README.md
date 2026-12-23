<p align="left">
  <img src="public/favicon.svg" width="48" height="48" alt="Logo Lab Jaringan 3D" />
</p>

# Lab Jaringan & FTTH 3D

Aplikasi pembelajaran jaringan komputer dan fiber optik (FTTH) berbasis web 3D interaktif untuk siswa SMK jurusan Teknik Komputer dan Jaringan (TKJ). Seluruh perangkat ditempatkan dalam satu ruang praktikum 4 dinding tertutup, tersambung dengan jalur kabel utuh, dilengkapi mode scroll terpandu, eksplorasi kamera bebas, tema Lab Siang/Malam, contoh konfigurasi perangkat, serta simulasi ping end-to-end tanpa backend.

![Tampilan Utama Lab Jaringan 3D Mode Siang](docs/screenshots/overview-siang.png)

---

## Fitur Utama

1. **Mode Scroll Terpandu (GSAP ScrollTrigger)**
   - Menggulir halaman menggerakkan kamera 3D secara sinkron menyusuri setiap zona praktikum: mulai dari ruang lab utama, penyambungan serat optik (Fusion Splicer Swift K33), 2 Mini Tiang ODP 12 Core, ONT Huawei, OLT HSGQ-G08L, FortiGate 30G, MikroTik CCR1036, TP-Link Omada 24 port, UniFi AP, tautan wireless MikroTik LHG PtP, hingga Cisco 2811.
   - Setiap bab menampilkan ringkasan fungsi, tabel interface dan alamat IP, contoh konfigurasi CLI/SOP lengkap dengan tombol **Salin**, penjelasan teknis, serta perintah verifikasi.

2. **Mode Bebas 3D & Kontrol Gerak Kamera**
   - Putar sudut pandang dengan klik kiri seret, zoom dengan roda gulir, serta geser kamera bebas ke **Kiri**, **Maju**, **Mundur**, dan **Kanan** memakai tombol layar, pintasan keyboard (`W` `A` `S` `D` atau tombol Panah), maupun klik kanan seret.
   - Hover perangkat untuk melihat sorotan bounding box dan nama perangkat; klik perangkat mana pun untuk zoom otomatis ke panel depan, meredupkan perangkat lain, dan membuka panel konfigurasi di sisi kanan. Tekan tombol **Kembali** atau `ESC` untuk kembali ke tampilan ruang lab.

3. **Mode Lab Siang & Lab Malam**
   - Tombol **Lab Malam / Lab Siang** mengubah pencahayaan ruangan 3D (lampu plafon, pencahayaan jendela, intensitas layar monitor & LED) sekaligus beralih tema antarmuka HUD secara serempak dengan kontras WCAG AA yang teruji di kedua mode.

4. **Simulasi Ping Interaktif (End-to-End FTTH & LAN)**
   - Pilih perangkat asal dan tujuan (misalnya `PC Guru` ke `Internet / OLT HSGQ FTTH`, `PC Siswa` ke `PC Cabang`, dan lainnya).
   - Jalur kabel yang dilewati disorot secara 3D sambil menjalankan animasi pulsa ICMP Request (biru) dan ICMP Reply (hijau) lengkap dengan daftar urutan hop secara real-time, termasuk jalur 7 hop melewati `ODP-2` ==[12 Core]==> `ODP-1` -> `OLT HSGQ` dan translasi NAT di `FortiGate 30G`.

5. **Zona Praktikum Fiber Optik (FTTH) Lengkap**
   - Teknisi duduk berproporsi manusia mengoperasikan **Fusion Splicer Swift K33** (layar X/Y aktif dengan animasi arc fusion) menyambungkan kabel feeder **12 core** warna standar TIA-598 ke pigtail **FTTH kuning** serta gulungan dropcore hitam.
   - **2 Mini Tiang ODP (`ODP-1` & `ODP-2`)** berwarna hitam ujung biru-putih yang saling terhubung melalui bentangan kabel udara FO 12 core hitam lengkap dengan *slack coil*, kotak ODP terbuka berisi splitter 1:8 dan 8 port SC biru, diteruskan kabel dropcore hitam ke coupler biru, patchcord kuning, **Roset FO**, dan **ONT Huawei** menuju **FortiGate 30G WAN**.

6. **Realisme 3D, Kontrol Animasi & Responsif Mobile**
   - Menggunakan Three.js `ACESFilmicToneMapping`, ruang warna `sRGB`, `RoomEnvironment`, bayangan lembut, bloom tipis pada indikator LED port berkedip, serta animasi titik data mengalir di setiap kabel dan link wireless.
   - Menyediakan tombol **Jeda Animasi** (`prefers-reduced-motion` didukung otomatis), navigasi keyboard penuh, dan tata letak responsif hingga lebar layar `360px`.

---

## Galeri Tangkapan Layar

### 1. Praktikum Fusion Splicer Swift K33 & Teknisi FO
Menampilkan teknisi dengan kacamata pelindung dan wearpack TKJ mengoperasikan Swift K33, pengupasan 12 core warna standar TIA-598, gulungan FTTH kuning, serta panduan SOP penyambungan.

![Fusion Splicer Swift K33 dan Teknisi FO](docs/screenshots/splicer-teknisi.png)

### 2. Dua Mini Tiang ODP Terhubung Kabel Udara 12 Core
Sepasang mini tiang `ODP-1 (Distribusi)` dan `ODP-2 (Splitter 1:8)` dengan kotak ODP terbuka, cadangan *slack coil*, dan bentangan kabel udara FO 12 core hitam yang juga bercabang ke meja splicer.

![Dua Mini Tiang ODP 12 Core](docs/screenshots/dua-odp-12core.png)

### 3. Mode Bebas 3D & Navigasi Kamera Kanan/Kiri
Eksplorasi seluruh sisi ruang lab tertutup memakai tombol **Kiri / Maju / Mundur / Kanan**, keyboard `WASD`/Panah, atau seret mouse tanpa terhalang area luar.

![Mode Bebas 3D dan Kontrol Gerak Kamera](docs/screenshots/mode-bebas-kamera.png)

### 4. Simulasi Ping 7 Hop (LAN ke FTTH / Internet via NAT)
Visualisasi jalur paket dari `PC Guru` melewati `Switch Omada 24P`, `MikroTik CCR1036`, `FortiGate 30G (NAT)`, `ONT Huawei`, `ODP-2`, `ODP-1`, hingga `OLT HSGQ`.

![Simulasi Ping 7 Hop ke OLT HSGQ](docs/screenshots/simulasi-ping.png)

### 5. Mode Lab Malam & Tampilan Mobile (`360px`)
| Mode Lab Malam (Desktop `1440px`) | Tampilan Mobile (`360px`) |
| --- | --- |
| ![Mode Lab Malam](docs/screenshots/overview-malam.png) | ![Tampilan Mobile 360px](docs/screenshots/tampilan-mobile.png) |

---

## Topologi & Daftar Perangkat

```text
[OLT HSGQ-G08L (PON 1)] --(FTTH Kuning)--> [ODP-1 Mini Tiang] ==(FO 12 Core Udara)==> [ODP-2 Mini Tiang]
                                                  ^                                         |
                                           (FTTH Kuning)                            (Dropcore Hitam)
                                                  |                                         v
                                     [Splicer Swift K33 + 12 Core]                  [Coupler -> Kuning]
                                                                                            |
                                                                                            v
                                                                                   [Roset & ONT Huawei]
                                                                                            | (WAN DHCP)
                                                                                            v
                                                                                    [FortiGate 30G (NAT)]
                                                                                            | 10.0.0.1/30 <-> .2/30
                                                                                            v
                                                                                   [MikroTik CCR1036]
                                                                                    /               \
                                                               (ether2 Trunk)      /                 \ (ether3 10.0.1.1/29)
                                                                                  v                   v
                                                                      [Switch Omada 24P]       [MikroTik LHG-A (.2)]
                                                                       /      |       \                 )))
                                                                (P3 V10)  (P5 V20)  (P7 PoE)         Wireless
                                                                  v          v          v               (((
                                                              [PC Guru] [PC Siswa] [UniFi AP]  [MikroTik LHG-B (.3)]
                                                                                                        |
                                                                                                        v (Fa0/0 .4)
                                                                                                 [Cisco 2811]
                                                                                                        | (Fa0/1 192.168.40.1/24)
                                                                                                        v
                                                                                                   [PC Cabang]
```

### Rencana Alamat IP Konsisten (`public/data/devices.json`)

| Perangkat | Interface / Segmen | Alamat IP / Keterangan | Platform Konfigurasi |
| --- | --- | --- | --- |
| **Fusion Splicer Swift K33** | Clamp Kiri / Kanan | 12 Core FO / Dropcore Hitam -> FTTH Kuning | SOP Fusion Splicing & TIA-598 |
| **2 Mini Tiang ODP** | ODP-1 <-> ODP-2 | Kabel 12 Core Udara + Passive Splitter 1:8 | Optical Power Budget FTTH |
| **ONT Huawei & Roset FO** | PON (SC/APC) / LAN1 | Bridge Mode ke FortiGate WAN | Web UI Huawei ONT |
| **OLT HSGQ-G08L** | PON 1 / GE1 Uplink | GPON 1490/1310 nm, VLAN Uplink 100 | CLI OLT HSGQ |
| **FortiGate 30G** | `wan` / `port1` | WAN DHCP (NAT tunggal) / LAN `10.0.0.1/30` | CLI FortiOS |
| **MikroTik CCR1036** | `ether1` / `ether2` / `ether3` | `10.0.0.2/30` / VLAN 10, 20, 30, 99 (`.1/24`) / `10.0.1.1/29` | MikroTik RouterOS v7 |
| **TP-Link Omada 24 port** | P1 Trunk / P3 / P5 / P7 PoE / SVI 99 | VLAN 10, 20, 30, 99 / Mgmt `192.168.99.2/24` | CLI Omada (JetStream) |
| **UniFi AP** | `port_eth` (PoE) / SSID | Mgmt `192.168.99.3/24` / Wi-Fi VLAN 30 (`192.168.30.0/24`) | UniFi Network + `set-inform` |
| **MikroTik LHG-A & LHG-B** | `bridge1` (`ether1` + `wlan1`) | LHG-A `10.0.1.2/29` (bridge) / LHG-B `10.0.1.3/29` (station-bridge) | MikroTik RouterOS Wireless |
| **Cisco 2811** | `Fa0/0` / `Fa0/1` | Uplink `10.0.1.4/29` / LAN Cabang `192.168.40.1/24` (DHCP) | Cisco IOS |

> **Catatan:** Translasi NAT hanya aktif di `FortiGate 30G`. Static route dua arah dilengkapi di FortiGate (`port1` -> `10.0.0.2`), MikroTik CCR (`0.0.0.0/0` -> `10.0.0.1`, `192.168.40.0/24` -> `10.0.1.4`), dan Cisco 2811 (`0.0.0.0/0` -> `10.0.1.1`). Sintaks perangkat yang bergantung pada seri/firmware ditandai `[Belum terverifikasi]` di panel konfigurasi.

---

## Teknologi & Struktur Proyek

- **Frontend & Build**: Vite 6, Vanilla JavaScript (ES Modules), CSS Custom Properties (Siang/Malam)
- **Grafis 3D & Animasi**: Three.js (`0.172.0`), GSAP + ScrollTrigger (`3.12.7`)
- **Arsitektur**: Statis 100% sisi klien tanpa backend (`public/data/devices.json`)

```text
.
├── docs/screenshots/          # Tangkapan layar dokumentasi README
├── public/
│   ├── favicon.svg            # Ikon SVG topologi & serat optik
│   ├── data/devices.json      # Data konfigurasi, IP, penjelasan & verifikasi perangkat
│   └── models/*.glb           # Aset model 3D GLB perangkat lab
├── src/
│   ├── main.js                # Inisialisasi scene, Mode Scroll/Bebas, kontrol gerak kamera
│   ├── style.css              # Gaya responsif, tema Siang/Malam & aksesibilitas
│   ├── scene/
│   │   ├── renderer.js        # WebGLRenderer ACESFilmic, bloom LED, pencahayaan Siang/Malam
│   │   ├── labRoom.js         # Ruang praktikum 4 dinding, meja, kursi, PC, papan topologi
│   │   ├── realisticDevices.js# Rak 19 inci, FortiGate, CCR1036, Omada, UniFi AP, LHG, Cisco
│   │   ├── fiberDevices.js    # OLT HSGQ, ONT Huawei, 2 Mini Tiang ODP, Swift K33, teknisi FO
│   │   ├── assets.js          # Pemasangan perangkat & pemetaan anchor port
│   │   ├── cables.js          # Rute kabel 3D (TubeGeometry) 12 core, FTTH, UTP & link wireless
│   │   ├── animations.js      # Kedip LED, aliran titik data & simulasi ping BFS
│   │   └── scrollTimeline.js  # Koreografi kamera berbasis GSAP ScrollTrigger
│   └── ui/
│       ├── configPanel.js     # Panel konfigurasi sisi kanan (Mode Bebas 3D)
│       ├── storySections.js   # Hidrasi bab materi scroll dari devices.json
│       ├── interaction.js     # Raycast hover/klik, zoom kamera & navigasi bawah
│       └── pingControl.js     # Kontrol antarmuka Simulasi Ping
├── index.html
├── package.json
├── vercel.json                # Konfigurasi framework Vite, rewrite SPA & header cache Vercel
└── vite.config.js             # Pengaturan server & pemisahan chunk vendor
```

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js 20+** dan **npm**.

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev

# 3. Build produksi (output di folder dist/)
npm run build

# 4. Pratinjau hasil build produksi
npm run preview
```

---

## Deploy ke Vercel

Proyek ini sudah dilengkapi [vercel.json](vercel.json) dan [.vercelignore](.vercelignore).

### Opsi 1: Melalui GitHub & Dashboard Vercel
```bash
git remote add origin https://github.com/<username>/<nama-repo>.git
git push -u origin main
```
Buka [vercel.com/new](https://vercel.com/new), impor repositori Anda, lalu klik **Deploy**.

### Opsi 2: Langsung via Vercel CLI
```bash
npm run deploy:prod
```
