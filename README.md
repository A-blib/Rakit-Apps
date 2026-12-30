# OrgSpace

Repo ini berisi tiga bagian OrgSpace:

| Folder | Isi | Mulai dari |
|---|---|---|
| [`OrgSpace-Apps/`](OrgSpace-Apps/) | Backend Spring Boot (REST API + database) dan app Android | [`OrgSpace-Apps/README.md`](OrgSpace-Apps/README.md) |
| [`OrgSpace-Website/`](OrgSpace-Website/) | Portal web Next.js (`orgspace.com`): landing page, pusat dokumentasi, dashboard monitoring & kritik saran | [`OrgSpace-Website/README.md`](OrgSpace-Website/README.md) |
| [`OrgSpace-Hosting/`](OrgSpace-Hosting/) | Sistem hosting publik Next.js (`orgspace.app/[namawebuser]` / `:3001`): tempat website pengguna tayang, dual-renderer & custom domain | [`OrgSpace-Hosting/README.md`](OrgSpace-Hosting/README.md) |

Web portal dan web hosting memakai REST API dari backend di `OrgSpace-Apps/backend/`.

## Ambil kode

```bash
# Windows: jalankan di folder pendek tanpa spasi, mis. C:\dev
git clone https://github.com/A-blib/Rakit-Apps.git OrgSpace
cd OrgSpace
git checkout develop
```

| Alat | Buka folder |
|---|---|
| Android Studio | `OrgSpace-Apps/android` |
| VS Code (backend) | `OrgSpace-Apps/backend` |
| VS Code (web portal) | `OrgSpace-Website` |
| VS Code (web hosting) | `OrgSpace-Hosting` |

Panduan setup lengkap (Windows & Linux): [`OrgSpace-Apps/docs/panduan-kolaborator.md`](OrgSpace-Apps/docs/panduan-kolaborator.md).
Agent AI di Windows: [`OrgSpace-Apps/SETUP-WINDOWS.md`](OrgSpace-Apps/SETUP-WINDOWS.md).

Cara tercepat menyalakan semuanya tanpa memasang Java, PostgreSQL, dan Node.js satu per satu: [Menjalankan dengan Docker](#menjalankan-dengan-docker).

## Menjalankan dengan Docker

Backend, PostgreSQL, portal web, dan hosting jalan di container Docker. App Android tetap di-build ke HP seperti biasa,
lalu memanggil backend di container.

```
HP (app Android) ── adb reverse (dev) / https://API_DOMAIN (prod) ──┐
                                                                    ▼
Docker:   postgres :5432  ◄──  backend :8080  ◄──  website :3000   (portal web)
                                    ▲
                                    └────────────  hosting :3001   (website organisasi)
```

| File | Isi |
|---|---|
| [`docker-compose.yml`](docker-compose.yml) | Development: port dibuka ke laptop, hot reload untuk portal web & hosting |
| [`docker-compose.prod.yml`](docker-compose.prod.yml) | Production (VPS): hanya Caddy yang terbuka (80/443, HTTPS otomatis) |
| [`.env.example`](.env.example) | Contoh **satu-satunya** file environment; disalin menjadi `.env` di root |
| `OrgSpace-Apps/backend/Dockerfile`, `OrgSpace-Website/Dockerfile`, `OrgSpace-Hosting/Dockerfile` | Cara membangun image tiap bagian |
| [`docker/caddy/Caddyfile`](docker/caddy/Caddyfile) | Reverse proxy production: domain API, portal, hosting, dan domain kustom organisasi |

### 1. Pasang Docker (sekali saja)

| OS | Pasang |
|---|---|
| Windows 10/11 | [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) dengan backend **WSL 2** |
| macOS | [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/) |
| Ubuntu | `sudo apt install -y docker.io docker-compose-v2 && sudo usermod -aG docker $USER` (logout-login setelahnya) |

Cek: `docker compose version` harus menampilkan versi **v2** atau lebih baru.

### 2. Isi `.env` di root repo

```bash
cp .env.example .env          # Windows (PowerShell/CMD): copy .env.example .env
```

Buka `.env`, lalu isi minimal dua nilai ini (tanpa tanda kutip):

| Variabel | Isi |
|---|---|
| `POSTGRES_PASSWORD` | Password database bebas, mis. `rahasia-orgspace-123` |
| `JWT_SECRET` | Minimal 32 karakter acak. Linux/macOS/Git Bash: `openssl rand -base64 48` |

Opsional: `GOOGLE_WEB_CLIENT_ID`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (untuk login Google/GitHub; minta ke Aris lewat
chat pribadi), `SEED_DEMO_TEMPLATES` (bawaan `true`: isi data demo provider dan 26 template di galeri), dan
`MIDTRANS_SERVER_KEY` (demo pembayaran langganan & template premium dengan Midtrans Sandbox, lihat
`OrgSpace-Apps/docs/rancangan/demo-payment-gateway.md`; kosong = tombol Bayar menjawab "Pembayaran belum disiapkan"). Kalau salah satu nilai wajib lupa diisi, Docker
langsung berhenti dengan pesan variabel mana yang kosong.

> File `.env` berisi rahasia dan **tidak di-commit** (sudah di `.gitignore`). File `.env` lama di
> `OrgSpace-Apps/backend/` dan `.env.local` di folder web tidak dipakai Docker; tetap berguna jika menjalankan tanpa Docker.

### 3. Nyalakan (development)

```bash
docker compose up -d --build
```

Build pertama butuh beberapa menit (mengunduh image Java, Node, PostgreSQL, dan semua dependency). Berikutnya cepat.

| Buka | Alamat |
|---|---|
| Swagger UI backend | http://localhost:8080/swagger-ui.html |
| Portal web (landing, `/docs`, `/dashboard`) | http://localhost:3000 |
| Hosting website organisasi | http://localhost:3001/{slug} |
| PostgreSQL (DBeaver / pgAdmin) | `localhost:5432`, user & password dari `.env` |

Saat pertama menyala, backend menjalankan migrasi Flyway dan seeder dev: 10 user dummy (`dummy1..10@templateapp.test`,
password ada di [`OrgSpace-Apps/README.md`](OrgSpace-Apps/README.md)), 3 organisasi contoh, dan, jika
`SEED_DEMO_TEMPLATES=true`, akun `demo-provider@templateapp.test` / `password123` beserta 26 template tayang di galeri.

Menjadikan akun admin dashboard portal web:

```bash
docker compose exec postgres psql -U templateapp -d templateapp \
  -c "UPDATE users SET is_admin = true WHERE lower(email) = 'nama@contoh.com';"
```

### 4. Sambungkan app Android

Build **debug** sudah memanggil `http://localhost:8080/api/`. Colok HP (USB debugging aktif), lalu:

```bash
adb reverse tcp:8080 tcp:8080    # app → backend di container
adb reverse tcp:3001 tcp:3001    # link website terbit → hosting di container
```

Jalankan app dari Android Studio seperti biasa. Perintah `adb reverse` perlu diulang setiap kali HP dicabut.

**Tidak punya HP Android (mis. pakai iPhone)? Pakai emulator.** App OrgSpace adalah app Android native, jadi tidak
bisa dipasang di iPhone.

1. Android Studio → **Device Manager** → **Create Virtual Device** → pilih HP (mis. Pixel) → system image Android 13+
   (pilih yang **dengan Google Play** jika ingin mencoba login Google).
2. Jika SDK Manager belum punya *Android Emulator* / *System Image*, centang lalu unduh.
3. Nyalakan emulator, jalankan dua perintah `adb reverse` di atas, lalu **Run**. Tidak ada kode yang perlu diubah.

Syarat emulator: virtualisasi (VT-x/AMD-V) aktif di BIOS (Windows: aktifkan juga *Windows Hypervisor Platform*), dan
RAM sebaiknya 16 GB karena Docker dan emulator jalan bersamaan.

iPhone tetap bisa dipakai mengecek tampilan **website** jika tersambung ke Wi-Fi yang sama dengan laptop:
`http://IP-LAPTOP:3000` (portal web) dan `http://IP-LAPTOP:3001/{slug}` (website organisasi). Portal Pengurus
(`/{slug}/admin`) belum bisa dari iPhone karena browser memanggil backend di `localhost:8080`.

Build **release** memanggil alamat server di `OrgSpace-Apps/android/app/build.gradle.kts` (`API_BASE_URL` blok `release`).
Setelah production memakai Docker + Caddy, ganti nilainya menjadi `https://{API_DOMAIN}/api/`.

### 5. Kerja sehari-hari

Ringkasan alur tim dari nol:

1. Pasang **Docker**, **Android Studio** (jika mengerjakan app), dan **VS Code**. Node.js, JDK, dan PostgreSQL tidak perlu.
2. Clone repo, `cp .env.example .env`, isi `POSTGRES_PASSWORD` dan `JWT_SECRET`.
3. `docker compose up -d --build`
4. Buka `OrgSpace-Apps/backend`, `OrgSpace-Website`, atau `OrgSpace-Hosting` di VS Code; `OrgSpace-Apps/android` di
   Android Studio.
5. Colok HP / nyalakan emulator → `adb reverse tcp:8080 tcp:8080` dan `adb reverse tcp:3001 tcp:3001` → **Run**.

VS Code hanya untuk **mengedit** kode backend; yang menjalankannya tetap Docker. Jangan klik Run/Debug backend di VS
Code saat container backend hidup (sama-sama memakai port 8080). Untuk debug dengan breakpoint, matikan dulu
container-nya: `docker compose stop backend`.

| Mau apa | Perintah |
|---|---|
| Lihat status container | `docker compose ps` |
| Lihat log (Ctrl+C untuk keluar) | `docker compose logs -f backend` (atau `website`, `hosting`, `postgres`) |
| Mengubah kode portal web / hosting | Tidak perlu apa-apa: hot reload, cukup refresh browser |
| Mengubah kode backend (Java) | `docker compose up -d --build backend` |
| Mengubah `.env` | `docker compose up -d` (container yang terdampak dibuat ulang) |
| Menambah library npm (`package.json` berubah) | `docker compose up -d --build --renew-anon-volumes website` (atau `hosting`) |
| Mematikan semua (data tetap ada) | `docker compose down` |
| Menghapus SEMUA data (database, upload) lalu mulai dari nol | `docker compose down -v` |
| Masuk ke database | `docker compose exec postgres psql -U templateapp -d templateapp` |

**Hanya menjalankan sebagian.** Misalnya Wahana mengerjakan portal web langsung di laptop (`npm run dev`) tetapi butuh
backend: `docker compose up -d postgres backend`, lalu di `OrgSpace-Website/.env.local` isi
`ORGSPACE_API_URL=http://localhost:8080/api`. Begitu juga untuk backend: matikan container backend
(`docker compose stop backend`) lalu jalankan dari VS Code; PostgreSQL di container tetap bisa dipakai lewat
`localhost:5432`.

### 6. Production di VPS

1. Arahkan DNS (record **A**) tiga domain ke IP VPS: `API_DOMAIN` (mis. `api.orgspace.app`), `PORTAL_DOMAIN`
   (mis. `orgspace.com`), dan `HOSTING_DOMAIN` (mis. `orgspace.app`), plus `www.` untuk portal & hosting.
2. Di VPS: clone repo, `cp .env.example .env`, isi bagian **WAJIB** dan **PRODUCTION**.
3. Nyalakan:

   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```

4. Caddy membuat sertifikat HTTPS otomatis. Cek: `docker compose -f docker-compose.prod.yml logs -f caddy`.

Hal penting di production:

- Hanya port **80 dan 443** yang dibuka (Caddy). PostgreSQL, backend, portal web, dan hosting tidak bisa diakses
  langsung dari internet.
- Domain kustom organisasi: Caddy meminta sertifikat HTTPS saat domain dibuka pertama kali, **hanya** jika backend
  menyatakan domain itu aktif dan website-nya online (`/internal/caddy/ask`).
- `NEXT_PUBLIC_*` milik Hosting ditanam saat build. Setelah mengganti domain di `.env`, wajib memakai `--build`.
- Backup: data ada di volume `orgspace-prod_pgdata`, `orgspace-prod_backend-data`, dan `orgspace-prod_backend-uploads`.
  Contoh backup database:
  `docker compose -f docker-compose.prod.yml exec postgres pg_dump -U templateapp templateapp > backup.sql`
- Update setelah `git pull`: `docker compose -f docker-compose.prod.yml up -d --build`.

### Kalau ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| `Bind for 0.0.0.0:5432 failed: port is already allocated` | PostgreSQL/aplikasi lain di laptop memakai port itu. Ganti `POSTGRES_PORT` (atau `BACKEND_PORT`, `WEBSITE_PORT`, `HOSTING_PORT`) di `.env`, mis. `5433` |
| `required variable POSTGRES_PASSWORD is missing` | `.env` belum dibuat di root repo atau nilainya masih kosong |
| Backend berhenti, log berisi `password authentication failed` | `POSTGRES_PASSWORD` diganti setelah database dibuat. Kembalikan nilai lama, atau hapus data dengan `docker compose down -v` |
| Hot reload tidak jalan di Windows | Simpan repo di dalam WSL (mis. `\\wsl$\Ubuntu\home\nama\OrgSpace`), bukan di `C:\`; akses file lintas sistem lambat dan perubahan kadang tidak terdeteksi |
| App Android: `Failed to connect to localhost/127.0.0.1:8080` | Ulangi `adb reverse tcp:8080 tcp:8080`, lalu cek `docker compose ps` bahwa backend `Up` |
| Build production Next.js gagal mengunduh font | Server butuh akses internet ke `fonts.googleapis.com` saat `next build` |

## Aturan singkat

- Kerja di cabang sendiri dari `develop`, pull request ke `develop`. Pesan commit Bahasa Indonesia.
- Jangan menggabungkan hosting publik user ke dalam portal web `OrgSpace-Website/` demi keamanan sesi admin dan isolasi domain.
- Jangan commit rahasia: `OrgSpace-Apps/backend/.env`, `OrgSpace-Apps/android/local.properties`, `OrgSpace-Website/.env.local`, `OrgSpace-Hosting/.env.local`, keystore.
