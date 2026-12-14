# AGENTS.md (root)

Repo ini berisi tiga project. Jangan bekerja dari root; pindah ke folder yang sesuai dan ikuti `AGENTS.md` di sana:

- **`OrgSpace-Apps/`** — backend Spring Boot + app Android: [`OrgSpace-Apps/AGENTS.md`](OrgSpace-Apps/AGENTS.md)
- **`OrgSpace-Website/`** — portal web Next.js (`orgspace.com`): [`OrgSpace-Website/AGENTS.md`](OrgSpace-Website/AGENTS.md)
- **`OrgSpace-Hosting/`** — tempat web user nebeng Next.js (`orgspace.app/[namawebuser]` / `:3001`): [`OrgSpace-Hosting/AGENTS.md`](OrgSpace-Hosting/AGENTS.md)

Satu perubahan sebaiknya hanya menyentuh satu folder. Jaga pemisahan tegas antara portal korporat (`OrgSpace-Website`) dan hosting website publik pengguna (`OrgSpace-Hosting`).

Pengecualian: file Docker di root (`docker-compose*.yml`, `.env.example`, `docker/`) dan `Dockerfile` tiap folder
memang mengatur ketiga project sekaligus.

---

## Menjalankan project dalam mode development (WAJIB diikuti agent)

Cara standar tim menjalankan project adalah **Docker**: PostgreSQL, backend, portal web, dan hosting jalan di
container; app Android di-build dari Android Studio ke HP asli atau emulator, lalu memanggil backend di container.
Jangan memasang Java/PostgreSQL/Node.js di laptop user hanya untuk menjalankan project, kecuali user memintanya
(cara tanpa Docker tetap ada di `OrgSpace-Apps/README.md` dan `OrgSpace-Apps/docs/panduan-kolaborator.md`).

Saat user meminta "jalankan project", "setup project", atau sejenisnya, kerjakan langkah berikut **berurutan** dan
jalankan perintah cek di setiap langkah. Jangan lanjut ke langkah berikutnya jika langkah sebelumnya gagal; laporkan
pesan errornya dan solusinya (tabel "Kalau ada masalah" di bawah).

### Langkah 1 — Cek alat yang dibutuhkan

| Alat | Perintah cek | Jika belum ada |
|---|---|---|
| Docker + Compose v2 | `docker compose version` | Windows/macOS: Docker Desktop (Windows dengan WSL 2). Ubuntu: `sudo apt install -y docker.io docker-compose-v2 && sudo usermod -aG docker $USER`, lalu logout-login |
| Docker menyala | `docker info` (tanpa error) | Windows/macOS: buka Docker Desktop. Ubuntu: `sudo systemctl start docker` |
| Git | `git --version` | Pasang Git |
| Android Studio + `adb` | `adb version` | Hanya jika user mengerjakan app Android. Pasang Android Studio, jalankan Setup Wizard (Standard) |

Node.js, JDK, dan PostgreSQL **tidak perlu** dipasang untuk menjalankan project dengan Docker.

### Langkah 2 — Ambil kode

```bash
git clone https://github.com/A-blib/Rakit-Apps.git OrgSpace   # Windows: di folder pendek tanpa spasi, mis. C:\dev
cd OrgSpace
git checkout main            # selama file Docker belum masuk main: git checkout docker/setup
```

Cek: file `docker-compose.yml` dan `.env.example` ada di root.

### Langkah 3 — Buat `.env` di root

```bash
cp .env.example .env         # Windows PowerShell/CMD: copy .env.example .env
```

Isi minimal dua nilai ini (tanpa tanda kutip):

- `POSTGRES_PASSWORD` — password database bebas.
- `JWT_SECRET` — minimal 32 karakter acak: `openssl rand -base64 48`.

Opsional: `GOOGLE_WEB_CLIENT_ID`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`. Jika kosong, login **email** tetap jalan
tetapi login Google/GitHub **tidak berfungsi**. Nilai rahasia (secret GitHub) diminta ke Aris lewat chat pribadi.
`SEED_DEMO_TEMPLATES=true` mengisi akun `demo-provider@templateapp.test` / `password123` beserta template contoh.

Aturan agent:

- **Jangan pernah commit `.env`** dan jangan menampilkan isi `JWT_SECRET`/`GITHUB_CLIENT_SECRET` di chat.
- Jika user meminta agent membuat nilainya, buat `POSTGRES_PASSWORD` dan `JWT_SECRET` acak langsung di file `.env`.

### Langkah 4 — Nyalakan semua layanan

```bash
docker compose up -d --build
```

Build pertama makan beberapa menit. Cek sampai semua sehat:

```bash
docker compose ps                                  # postgres (healthy), backend, website, hosting: Up
docker compose logs backend | grep "Started"       # backend selesai menyala (migrasi Flyway sudah jalan)
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/templates   # harus 200
```

| Layanan | Alamat di laptop |
|---|---|
| Swagger UI backend | http://localhost:8080/swagger-ui.html |
| Portal web (landing, `/docs`, `/dashboard`) | http://localhost:3000 |
| Hosting website organisasi | http://localhost:3001/{slug} |
| PostgreSQL | `localhost:5432`, user/password dari `.env` |

Akun siap pakai dari seeder dev: `dummy1..10@templateapp.test` (password di `OrgSpace-Apps/README.md`). Menjadikan akun
admin dashboard portal web:

```bash
docker compose exec postgres psql -U templateapp -d templateapp \
  -c "UPDATE users SET is_admin = true WHERE lower(email) = 'nama@contoh.com';"
```

### Langkah 5 — Buka kode di editor

| Yang dikerjakan | Buka folder | Editor |
|---|---|---|
| Backend Spring Boot | `OrgSpace-Apps/backend` | VS Code |
| Portal web | `OrgSpace-Website` | VS Code |
| Hosting | `OrgSpace-Hosting` | VS Code |
| App Android | `OrgSpace-Apps/android` | Android Studio (Gradle JDK = JDK 21 / bawaan Android Studio) |

### Langkah 6 — Jalankan app Android

Build **debug** sudah memanggil `http://localhost:8080/api/` (`OrgSpace-Apps/android/app/build.gradle.kts`); tidak
ada kode yang perlu diubah. `adb reverse` meneruskan `localhost` di HP/emulator ke laptop, lalu ke container.

**A. HP Android asli (USB debugging aktif):**

```bash
adb devices                      # status harus "device", bukan "unauthorized"
adb reverse tcp:8080 tcp:8080    # app → backend
adb reverse tcp:3001 tcp:3001    # link website terbit → hosting
```

Lalu klik **Run** di Android Studio. Ulangi `adb reverse` setiap HP dicabut/dicolok ulang.

**B. Emulator (untuk anggota tim tanpa HP Android, mis. pemakai iPhone):**

1. Android Studio → **Device Manager** → **Create Virtual Device** → pilih HP (mis. Pixel) → system image Android 13+.
   Pilih image **dengan Google Play** jika perlu mencoba login Google.
2. Jika SDK Manager belum punya *Android Emulator* / *System Image*, centang lalu unduh.
3. Nyalakan emulator, jalankan dua perintah `adb reverse` di atas, lalu klik **Run**.
4. Syarat: virtualisasi (VT-x/AMD-V) aktif di BIOS; RAM laptop sebaiknya 16 GB karena Docker dan emulator jalan bersamaan.

App OrgSpace adalah app Android native, jadi **tidak bisa** dijalankan di iPhone. iPhone tetap bisa mengecek
tampilan website lewat Wi-Fi yang sama dengan laptop: `http://IP-LAPTOP:3000` (portal web) dan
`http://IP-LAPTOP:3001/{slug}` (website organisasi). Portal Pengurus (`/{slug}/admin`) belum bisa dari iPhone karena
browser memanggil backend di `localhost:8080`.

Login Google di HP/emulator juga butuh SHA-1 debug keystore laptop itu didaftarkan di Google Cloud Console
(`OrgSpace-Apps/README.md` bagian "Setup OAuth"); tanpa itu muncul `DEVELOPER_ERROR`.

### Langkah 7 — Alur kerja harian

| Situasi | Yang dilakukan |
|---|---|
| Mengubah kode portal web / hosting | Simpan file, refresh browser (hot reload). Tidak perlu perintah apa pun |
| Mengubah kode backend (Java) | `docker compose up -d --build backend` |
| Mengubah `.env` | `docker compose up -d` |
| Menambah library npm (`package.json` berubah) | `docker compose up -d --build --renew-anon-volumes website` (atau `hosting`) |
| Debug backend dengan breakpoint | `docker compose stop backend`, lalu jalankan backend dari VS Code (butuh JDK 21 + `OrgSpace-Apps/backend/.env`, lihat README OrgSpace-Apps). PostgreSQL di container tetap dipakai lewat `localhost:5432` |
| Mengerjakan portal web langsung di laptop (`npm run dev`) | `docker compose stop website`; isi `OrgSpace-Website/.env.local` dengan `ORGSPACE_API_URL=http://localhost:8080/api` |
| Melihat log | `docker compose logs -f backend` (atau `website`, `hosting`, `postgres`) |
| Selesai kerja | `docker compose down` (data tetap ada) |
| Reset total database & upload | `docker compose down -v` (minta konfirmasi user dulu: data hilang permanen) |

Aturan agent:

- **Jangan menjalankan backend dari VS Code / `./mvnw spring-boot:run` saat container backend masih hidup**: keduanya
  memakai port 8080. Matikan container dulu.
- Setelah mengubah kode backend, selalu build ulang container lalu cek ulang `curl http://localhost:8080/api/templates`.
- Jangan menjalankan `docker compose down -v` tanpa persetujuan user.
- Mode production (`docker-compose.prod.yml`) hanya untuk VPS; jangan dipakai untuk development.

### Kalau ada masalah

| Gejala | Solusi |
|---|---|
| `port is already allocated` | Port dipakai aplikasi lain. Ganti `POSTGRES_PORT` / `BACKEND_PORT` / `WEBSITE_PORT` / `HOSTING_PORT` di `.env` |
| `required variable ... is missing` | `.env` belum ada di root atau nilai wajib masih kosong |
| Backend mati, log: `password authentication failed` | `POSTGRES_PASSWORD` diganti setelah database dibuat. Kembalikan nilai lama, atau `docker compose down -v` (dengan izin user) |
| App: `Failed to connect to localhost/127.0.0.1:8080` | Ulangi `adb reverse tcp:8080 tcp:8080`; cek `docker compose ps` backend `Up` |
| Hot reload tidak jalan di Windows | Simpan repo di dalam WSL, bukan di `C:\` |
| Emulator tidak mau menyala | Aktifkan virtualisasi di BIOS; di Windows aktifkan *Windows Hypervisor Platform* |

Panduan lengkap untuk manusia (termasuk production di VPS): `README.md` bagian "Menjalankan dengan Docker".
