# Laporan Setup Langkah A — Farid

## 1. Hasil Pengecekan Laptop Farid

**Skor:** 15 / 15  
**Rating:** **A — Sangat layak**

| Kriteria | Data laptop | Nilai | Poin |
|---|---|---|---|
| RAM | 16 GB DDR5 5600 MT/s (usable Windows 15,19 GB, sisa dicadangkan iGPU) | Baik | 3 |
| Prosesor | AMD Ryzen 7 7735HS (8 core / 16 thread) | Baik | 3 |
| Penyimpanan | SSD 477 GB (Micron), sisa C: 58,47 GB (D: 183 GB) | Baik | 3 |
| Virtualisasi | Aktif (`VirtualizationFirmwareEnabled = True`, WHPX operasional) | Baik | 3 |
| Sistem operasi | Windows 11 Home Single Language 26H2 (Build 26300) | Baik | 3 |

## 2. Versi Alat & Perangkat Android

| Komponen | Versi / Detail |
|---|---|
| Git | `2.56.0.windows.2` |
| Docker | `29.10.1` (Docker Desktop WSL 2 engine) |
| Docker Compose | `v5.8.1` |
| Android Studio | `2026.2.3.6` (JDK 21 `Eclipse Adoptium jdk-21.0.12.101-hotspot`) |
| Android Debug Bridge (`adb`) | `1.0.41` (`37.0.1-15733141`) |
| Perangkat Android | Emulator `Pixel_7_API_34` (`emulator-5554`), Android **14** (API 34), Google Play `x86_64` |

## 3. Project Lama yang Ditemukan & Tindakan

1. **`C:\dev\OrgSpace`** — berada di branch `main` (commit awal `c7302a6`), `git status` bersih, tanpa commit yang belum di-push, dan file `.env` sudah tersedia (dengan konfigurasi wajib dan `SEED_DEMO_TEMPLATES=true`). Folder ini **dipertahankan** dan diperbarui dengan `git checkout main; git pull` ke `3f45b7a`.
2. **`C:\Users\FARID\Desktop\Rakit-Apps`** — clone lama di branch `main` (commit `7df29cb`), `git status` bersih, tanpa commit yang belum di-push, belum ada `.env`. Atas persetujuan Farid, folder ini **dihapus** agar tidak terjadi duplikasi repo.
3. **PostgreSQL native Windows** — tidak ditemukan layanan PostgreSQL yang terpasang langsung di Windows (`Get-Service *postgres*` kosong), sehingga port `5432` tidak bentrok dengan container Docker.

## 4. Checklist Tes A.2 (Terverifikasi oleh Farid)

**Terminal**

- [x] `git --version` → muncul versi Git
- [x] `docker compose version` → muncul versi **v2** atau lebih baru (`v5.8.1`)
- [x] `docker compose ps` → `postgres` (**healthy**), `backend`, `website`, `hosting` berstatus **Up**
- [x] `adb devices` → `emulator-5554` berstatus `device`
- [x] `adb reverse --list` → ada `tcp:8080` dan `tcp:3001`

**Browser di laptop**

- [x] http://localhost:8080/swagger-ui.html → Swagger backend terbuka
- [x] http://localhost:3000 → landing page OrgSpace tampil
- [x] http://localhost:3001 → diarahkan ke landing page portal web

**App di HP / emulator**

- [x] App **OrgSpace** terbuka tanpa crash
- [x] Login `dummy3@templateapp.test` / `password123` berhasil, masuk ke dashboard pembuat website
- [x] Daftar template di galeri muncul (template contoh dari data demo)
- [x] Logout, login `dummy8@templateapp.test` / `password123` → bisa beralih ke **mode provider**

**Ketahanan**

- [x] `docker compose down`, lalu `docker compose up -d`. Setelah backend menyala lagi, login `dummy3` di app masih berhasil (data tidak hilang)
- [x] Tutup emulator, buka lagi, ulangi dua perintah `adb reverse`, app tetap bisa login

## 5. Kendala Selama Setup & Cara Mengatasinya

1. **Docker Desktop belum menyala saat pengecekan awal:** `docker info` gagal terhubung ke `dockerDesktopLinuxEngine`. Diatasi dengan membuka Docker Desktop dan memastikan engine berbasis WSL 2 berstatus *Engine running*.
2. **Unduhan paralel terputus (`Connection reset` / `ECONNRESET`):** Build Docker (`npm ci` pada `hosting`/`website`) dan unduhan system image emulator via `sdkmanager` sempat terputus saat dijalankan bersamaan. Diatasi dengan menjalankan build `hosting` lalu `website` secara berurutan lebih dulu (`docker compose build hosting`, lalu `docker compose build website`, lalu `docker compose up -d`), kemudian mengunduh system image `system-images;android-34;google_apis_playstore;x86_64` secara terpisah.
3. **System image Android 34 belum tuntas terunduh & AVD belum tersedia:** Folder system image sebelumnya hanya berisi sisa `.installer` yang belum selesai. Diatasi dengan menuntaskan unduhan via `sdkmanager` dan membuat AVD `Pixel_7_API_34` via `avdmanager`.
4. **Konfigurasi default AVD CLI menonaktifkan Play Store & GPU:** `avdmanager` mengisi `PlayStore.enabled=no` dan `hw.gpu.enabled=no` pada `config.ini`. Diatasi dengan mengubah keduanya menjadi `yes` sebelum menjalankan emulator.
