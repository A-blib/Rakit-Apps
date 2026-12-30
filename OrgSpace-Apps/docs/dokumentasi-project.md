# Dokumentasi Project: OrgSpace (dulu Rakit)

Dokumen ini menjelaskan **cara kerja project dari dalam**: bagian-bagiannya, cara bagian itu saling terhubung, dan alasan dibuat seperti itu. Bacalah dari atas ke bawah. Setiap bagian merujuk ke file aslinya supaya bisa langsung dibuka di VS Code atau Android Studio.

- Cara menyiapkan dan menjalankan project → `README.md` (Linux) dan `docs/panduan-kolaborator.md` (Windows & Linux, untuk anggota tim)
- Catatan per fase (yang dikerjakan, latihan) → `docs/catatan-belajar/`
- Dokumen ini → **memahami** project

> Status dokumen: diperbarui sampai **Fase R2** (revisi OrgSpace: desain Biru Semangat & Plus Jakarta Sans). Rancangan fitur pembuatan website: [`rancangan/alur-pembuatan-website.md`](rancangan/alur-pembuatan-website.md). Rancangan fitur provider: [`rancangan/alur-provider.md`](rancangan/alur-provider.md). Screenshot setiap layar ada di README bagian "Tampilan".

---

## Daftar isi

1. [Gambaran besar](#1-gambaran-besar)
2. [Struktur backend](#2-struktur-backend)
3. [Lapisan kode: perjalanan satu request](#3-lapisan-kode-perjalanan-satu-request)
4. [Konfigurasi dan profile](#4-konfigurasi-dan-profile)
5. [Database](#5-database)
6. [Keamanan: login, JWT, refresh token](#6-keamanan-login-jwt-refresh-token)
7. [Login Google & GitHub, penyambungan akun](#7-login-google--github-penyambungan-akun)
8. [Onboarding, mode, dan data dummy](#8-onboarding-mode-dan-data-dummy)
9. [Format error](#9-format-error)
10. [Daftar endpoint](#10-daftar-endpoint)
11. [Test](#11-test)
12. [Resep: menambah endpoint baru](#12-resep-menambah-endpoint-baru)

**Bagian Android**

13. [Struktur app Android](#13-struktur-app-android)
14. [Tema dan token desain](#14-tema-dan-token-desain)
15. [Jaringan: Retrofit, token, dan refresh otomatis](#15-jaringan-retrofit-token-dan-refresh-otomatis)
16. [Penyimpanan sesi di HP](#16-penyimpanan-sesi-di-hp)
17. [Saat app dibuka: splash, layar awal, intro, dashboard](#17-saat-app-dibuka-splash-layar-awal-intro-dashboard)
18. [Masuk & daftar dengan email](#18-masuk--daftar-dengan-email)
19. [Login Google & GitHub di Android](#19-login-google--github-di-android)
20. [Onboarding, menu profil, pengaturan, keluar](#20-onboarding-menu-profil-pengaturan-keluar)

**Fitur provider**

21. [Backend Dashboard Provider](#21-backend-dashboard-provider)
22. [Dashboard Provider di Android](#22-dashboard-provider-di-android)

**Fitur pembuatan website**

23. [Backend galeri Template & profil pembuat website](#23-backend-galeri-template--profil-pembuat-website)
24. [Dashboard Pembuat Website di Android](#24-dashboard-pembuat-website-di-android)
25. [Backend Upload dan mesin pengecekan](#25-backend-upload-dan-mesin-pengecekan)
26. [Upload di Android (langkah 1–3)](#26-upload-di-android-langkah-13)
27. [Editor Tandai bagian](#27-editor-tandai-bagian)
28. [Coba, Kirim, dan paket template](#28-coba-kirim-dan-paket-template)
29. [Paket template untuk pembuat website](#29-paket-template-untuk-pembuat-website)
30. [Editor template mode di Android](#30-editor-template-mode-di-android)
31. [Ruang kerja organisasi (OrgSpace)](#31-ruang-kerja-organisasi-orgspace)
32. [Dashboard pembuat website OrgSpace (W1–W4)](#32-dashboard-pembuat-website-orgspace-w1w4)
33. [Portal web: landing, dokumentasi, monitoring, kritik & saran (WEB1)](#33-portal-web-landing-dokumentasi-monitoring-kritik--saran-web1)
34. [Glosarium](#34-glosarium)

---

## 1. Gambaran besar

```
┌─────────────────────┐   HTTP + JSON    ┌──────────────────────────┐   SQL    ┌──────────────┐
│  App Android (HP)   │ ───────────────► │  Backend Spring Boot     │ ───────► │  PostgreSQL  │
│  Java, XML Views    │ ◄─────────────── │  (laptop, port 8080)     │ ◄─────── │  templateapp │
└─────────────────────┘                  └──────────────────────────┘          └──────────────┘
          │  adb reverse tcp:8080 tcp:8080          │
          └─ HP memanggil http://localhost:8080 ────┘   (diteruskan lewat kabel USB ke laptop)
```

- **App Android** (Java + XML Views, mulai Fase 05) menampilkan layar dan menyimpan token login di HP secara terenkripsi.
- **Backend** menyimpan akun, memeriksa password, dan membuat token. Semua endpoint diawali `/api`.
- **PostgreSQL** menyimpan data. Struktur tabelnya hanya diubah lewat file migrasi Flyway.

Satu akun bisa dimasuki lewat beberapa cara (email, Google, GitHub) dan punya dua mode (pembuat website, penyedia template).

---

## 2. Struktur backend

```
backend/src/main/java/com/aris/templateapp/
├── TemplateAppApplication.java   ← titik mulai app (method main)
├── config/       pengaturan: AppProperties, OpenApiConfig (Swagger), TimeConfig (Clock)
├── security/     SecurityConfig, JwtService, JwtAuthFilter, CurrentUser, TokenGenerator,
│                 GoogleTokenVerifier, GitHubOAuthClient (penghubung ke Google & GitHub)
├── common/
│   ├── exception/    ErrorCode, ApiException, GlobalExceptionHandler
│   ├── response/     ErrorResponse
│   ├── persistence/  PersistableEnum (+ converter) untuk enum ↔ teks database
│   └── util/         Emails (normalisasi email)
├── auth/         daftar/masuk/refresh/keluar, identitas login, refresh token, tiket,
│   │             AccountLinkingService (penyambungan), GitHubAuthService (alur GitHub)
│   └── dto/          RegisterRequest, LoginRequest, GoogleLoginRequest, AuthResponse, ...
├── user/         User, profil pembuat website, /users/me, metode login terhubung (IdentityController)
│   └── dto/          UserResponse, IdentityResponse
├── provider/     ProviderProfile (profil penyedia template + status)
└── seed/         DummyDataSeeder (10 user dummy, hanya profile dev)
```

Kode **dikelompokkan per fitur** (`auth/`, `user/`, `provider/`), bukan per jenis (`controllers/`, `services/`). Dengan cara ini, semua yang berhubungan dengan login ada di satu folder.

Resource (`backend/src/main/resources/`):

| File | Isi |
|---|---|
| `application.yml` | Konfigurasi bersama semua profile |
| `application-dev.yml` / `-prod.yml` | Tambahan khusus profile dev / prod |
| `db/migration/V*.sql` | Migrasi Flyway (struktur tabel) |

---

## 3. Lapisan kode: perjalanan satu request

Setiap fitur memakai lapisan yang sama:

```
Request HTTP
   │
   ▼
[Filter keamanan]  JwtAuthFilter: ada token sah? → tandai "sudah login"
   │
   ▼
[Controller]       AuthController / UserController
   │               - menerima JSON → DTO (record), memvalidasi dengan @Valid
   │               - TIDAK berisi logika bisnis
   ▼
[Service]          AuthService, RefreshTokenService, UserService
   │               - logika bisnis + @Transactional
   │               - melempar ApiException jika ada aturan yang dilanggar
   ▼
[Repository]       UserRepository, UserIdentityRepository, ...
   │               - interface Spring Data JPA; query dibuat otomatis dari nama method
   ▼
[Entity]           User, UserIdentity, RefreshToken, ...  ↔  tabel database
```

Hasilnya dikembalikan lewat jalur yang sama: Entity → diubah jadi **DTO** di service → dikirim controller sebagai JSON.

**Kenapa Entity tidak dikirim langsung?** Entity bisa berisi data rahasia (mis. `passwordHash`) dan relasi LAZY yang memicu query tak terduga. DTO hanya berisi field yang memang boleh dilihat app.

### Contoh: `POST /api/auth/login`

1. `JwtAuthFilter` melihat tidak ada header `Authorization`, jadi request diteruskan sebagai tamu. Ini boleh, karena `/api/auth/**` publik di `SecurityConfig`.
2. `AuthController.login` mengubah JSON jadi `LoginRequest`. `@Valid` memeriksa field wajib. Kalau gagal, `GlobalExceptionHandler` membalas `400 VALIDATION_ERROR`.
3. `AuthService.login`:
   - menormalkan email (`Emails.normalize`: huruf kecil, tanpa spasi)
   - mencari user; kalau tidak ada → `INVALID_CREDENTIALS`
   - mencari identitas `local`; kalau tidak ada → `USE_SOCIAL_LOGIN` (akun dibuat lewat Google/GitHub)
   - mencocokkan password dengan hash BCrypt; kalau salah → `INVALID_CREDENTIALS`
   - membuat access token (`JwtService`) dan refresh token (`RefreshTokenService`)
   - menyusun `UserResponse` (`UserService.toResponse`)
4. Controller mengembalikan `AuthResponse`, lalu Spring mengubahnya menjadi JSON.

### Dependency injection

Class bertanda `@Service`, `@Component`, `@Configuration`, `@RestController` dibuat sekali oleh Spring (disebut **bean**). Spring lalu "menyuntikkan" bean itu ke konstruktor class lain. Contohnya `AuthService` menerima `UserRepository`, `JwtService`, dan seterusnya lewat konstruktor. `@RequiredArgsConstructor` (Lombok) membuat konstruktor itu otomatis dari semua field `final`.

---

## 4. Konfigurasi dan profile

```
application.yml (selalu dibaca)
   + application-dev.yml   ← jika profile dev aktif  (membaca backend/.env, log DEBUG)
   + application-prod.yml  ← jika profile prod aktif (Swagger dimatikan)
   + application-test.yml  ← saat test (src/test/resources)
```

- Nilai rahasia **tidak** ditulis di yml, tapi dibaca dari environment variable: `${DB_PASSWORD}`. Bentuk `${NAMA:default}` berarti "pakai default kalau variabelnya tidak ada".
- Di profile dev, `spring.config.import: optional:file:.env[.properties]` membaca `backend/.env` sebagai daftar properti.
- Semua pengaturan `app.*` dikumpulkan di **`AppProperties`** (record). Class lain cukup meminta `AppProperties` lewat konstruktor. `@Validated` membuat app gagal start kalau, misalnya, `JWT_SECRET` kurang dari 32 karakter.
- **`Clock`** (`TimeConfig`) adalah sumber "waktu sekarang". Class lain tidak memanggil `Instant.now()` langsung, supaya test bisa memakai jam palsu.

---

## 5. Database

### Tabel dan relasi

```
users ─┬─< user_identities     (1 user : banyak identitas; maks 1 per provider)
       ├─< refresh_tokens      (1 user : banyak sesi/perangkat)
       ├─< auth_tickets        (tiket sekali pakai: state GitHub, hasil login, link)
       ├── creator_profiles    (1 : 0..1, primary key = user_id)
       ├── provider_profiles   (1 : 0..1, primary key = user_id)
       ├─< template_folders ──< templates.folder_id   (folder "Template Anda", V22)
       ├─< templates ──┬─< template_checks ──< template_check_issues
       │               └─< template_events   (dilihat / didownload)
       └─< notifications
```

| Tabel | Fungsi | Catatan penting |
|---|---|---|
| `users` | Satu akun | `email` unik tanpa beda huruf besar/kecil (index `lower(email)`); `active_mode` default `creator` |
| `user_identities` | Cara masuk: `local` (email+password), `google`, `github` | `password_hash` hanya untuk `local` (dijaga CHECK); `UNIQUE(provider, provider_user_id)` |
| `refresh_tokens` | Sesi login per perangkat | Hanya hash SHA-256 yang disimpan; `replaced_by` terisi saat dirotasi |
| `auth_tickets` | Tiket sementara (lihat bagian 7) | Hash, sekali pakai, ada masa berlaku; `payload` jsonb ↔ `Map` di Java |
| `creator_profiles` | Data mode pembuat website | Ada = user punya peran `creator` |
| `provider_profiles` | Data mode penyedia template + status `active`/`suspended` | Ada = user punya peran `provider` |
| `templates` | Template milik provider (Fase 11) | `status` draft/checking/published/check_failed/disabled; `warning_count` disimpan agar filter "Perlu perbaikan" cepat |
| `template_folders` | Folder buatan provider di "Template Anda" (ala Google Drive, V22) | Nama unik per provider via index `lower(name)`; `templates.folder_id` `ON DELETE SET NULL` sehingga hapus folder tidak menghapus template |
| `template_checks` + `template_check_issues` | Hasil pengecekan otomatis per versi + daftar error/peringatan | Pengecekan terakhir = `version` tertinggi |
| `template_events` | Kejadian dilihat & didownload | Index unik `(project_id, type)`: satu project dihitung sekali |
| `notifications` | Notifikasi di dalam app | `resolved_at` diisi saat masalahnya beres |

### Aturan migrasi Flyway

- File `V1__...sql` sampai `V11__...sql` dijalankan berurutan **sekali saja**. Riwayatnya dicatat di tabel `flyway_schema_history`.
- **Jangan pernah mengubah file migrasi yang sudah dijalankan.** Flyway menyimpan checksum setiap file. Kalau file berubah, app menolak start. Untuk mengubah struktur tabel, buat file baru `V7__...sql`.
- `spring.jpa.hibernate.ddl-auto=validate`: Hibernate hanya **mengecek** Entity cocok dengan tabel, tidak membuat atau mengubah tabel.

### Entity dan enum

- Entity (`@Entity`) memetakan satu baris tabel menjadi satu objek Java. Nama kolom `display_name` otomatis cocok dengan field `displayName`.
- Kolom enum di database berisi teks huruf kecil (`creator`, `google`), sesuai CHECK constraint. Di Java, enum memakai huruf besar (`ActiveMode.CREATOR`). Penghubungnya adalah `PersistableEnum` + `JpaConverter` di setiap enum. `@JsonValue` membuat JSON juga memakai huruf kecil (`"activeMode": "creator"`).
- Relasi `@ManyToOne(fetch = LAZY)`: data `User` milik sebuah `UserIdentity` baru diambil dari database saat benar-benar dipakai.

---

## 6. Keamanan: login, JWT, refresh token

### Dua jenis token

| | Access token (JWT) | Refresh token |
|---|---|---|
| Bentuk | `xxxxx.yyyyy.zzzzz` (JWT HS256, berisi `sub` = ID user) | 43 karakter acak |
| Umur | 15 menit | 30 hari |
| Dipakai untuk | Header `Authorization: Bearer <token>` di setiap request | Hanya untuk meminta access token baru |
| Disimpan di server? | **Tidak**. Server cukup memeriksa tanda tangannya | **Ya**, tapi hanya hash SHA-256-nya |
| Bisa dicabut? | Tidak (karena itu umurnya pendek) | Ya (keluar, rotasi) |

**Kenapa dua token?** Access token dikirim di setiap request, jadi umurnya dibuat pendek. Kalau sampai bocor, token itu cepat tidak berlaku. Refresh token jarang dikirim dan bisa dicabut, jadi user tidak perlu sering login ulang.

### Pemeriksaan setiap request (`JwtAuthFilter` + `SecurityConfig`)

```
Request ──► JwtAuthFilter
              ├─ header "Bearer <token>" sah?  → SecurityContext berisi UUID user
              └─ tidak ada / tidak sah          → tetap diteruskan sebagai tamu
          ──► SecurityConfig.authorizeHttpRequests
              ├─ /api/auth/**, Swagger, /error  → boleh tanpa login
              └─ selain itu, tamu               → 401 {"code":"UNAUTHORIZED"} (unauthorizedEntryPoint)
          ──► Controller → CurrentUser.id() mengambil UUID user
```

### Password

- Password disimpan sebagai hash **BCrypt** (`PasswordEncoder` di `SecurityConfig`). BCrypt sengaja lambat dan memakai "garam" acak, jadi hash yang sama tidak pernah muncul dua kali.
- Panjang password 8–72 karakter. BCrypt hanya membaca 72 byte pertama.
- Saat email tidak ditemukan, `AuthService` tetap menjalankan BCrypt terhadap hash palsu. Tujuannya supaya lama respons "email tidak ada" dan "password salah" sama, sehingga penyerang tidak bisa menebak email yang terdaftar dari waktu respons.

### Rotasi refresh token (`RefreshTokenService`)

```
Masuk          → token A dibuat
Refresh(A)     → A dicabut (replaced_by = B), token B dibuat      ✔
Refresh(B)     → B dicabut (replaced_by = C), token C dibuat      ✔
Refresh(A) lagi→ A sudah pernah ditukar! Kemungkinan dicuri.
                 → SEMUA token user dicabut (C ikut mati), balas 401 ✘
                 → pemilik asli harus login ulang; pencuri juga tidak bisa lanjut
Keluar(C)      → C dicabut (tanpa replaced_by)
```

Detail implementasi yang penting:
- `findByTokenHash` memakai **kunci baris** (`PESSIMISTIC_WRITE`). Kalau dua request refresh dengan token yang sama datang bersamaan, request kedua menunggu, lalu melihat token itu sudah dirotasi.
- `@Transactional(noRollbackFor = ApiException.class)`: pencabutan semua token harus tetap tersimpan walaupun method lalu melempar error 401. Tanpa ini, transaksi di-rollback dan pencabutannya batal.

---

## 7. Login Google & GitHub, penyambungan akun

### Satu bentuk data: `SocialProfile`

Google dan GitHub memberi data dengan bentuk yang berbeda. Penghubungnya mengubah data itu menjadi satu bentuk yang sama, yaitu `SocialProfile(provider, providerUserId, email, emailVerified, displayName, avatarUrl)`:

| Penghubung | Masukan | Yang dicek |
|---|---|---|
| `GoogleTokenVerifier` | `idToken` dari Credential Manager di HP | Tanda tangan Google, penerbit, kedaluwarsa, **audience = Web Client ID kita** |
| `GitHubOAuthClient` | `code` dari callback GitHub | Menukar `code` → access token GitHub (pakai client secret), lalu `/user` dan `/user/emails` (email **primary** + status **verified**) |

Setelah itu, `AccountLinkingService` hanya bekerja dengan `SocialProfile`, tanpa peduli datanya dari Google atau GitHub.

Yang dipakai sebagai kunci identitas adalah **`providerUserId`** (Google: `sub`, GitHub: ID angka), bukan email. Email bisa diganti user, tapi ID itu tidak berubah.

### Keputusan masuk (`AccountLinkingService.signIn`)

```
SocialProfile masuk
  │
  ├─ identitas (provider, providerUserId) sudah ada? ──ya──► masuk ke pemiliknya (isNewUser=false)
  │
  └─ belum ada
       │
       ├─ email TERVERIFIKASI & sudah dipakai user lain?
       │      └─ ya ──► JANGAN sambungkan otomatis.
       │               Simpan identitas di tiket LINK (10 menit), balas
       │               409 ACCOUNT_LINK_REQUIRED { linkToken, existingMethods }
       │
       └─ tidak / email kosong / belum terverifikasi
              └──► buat user baru + identitas (isNewUser=true)
                   (email yang belum terverifikasi TIDAK disimpan ke users.email)
```

**Kenapa tidak disambungkan otomatis?** Bayangkan seseorang membuat akun GitHub dan menulis email milikmu (tanpa verifikasi). Kalau backend langsung menyambungkan berdasarkan email, orang itu bisa masuk ke akunmu. Karena itu, penyambungan hanya terjadi setelah user **membuktikan** dirinya pemilik akun lama dengan cara masuk memakai metode lama.

### Menyelesaikan penyambungan (`completePendingLink`)

```
App menerima ACCOUNT_LINK_REQUIRED (linkToken, existingMethods=["google"])
  → tampilkan dialog "Email ini sudah terdaftar dengan Google. Masuk dengan Google untuk menyambungkan GitHub."
  → user masuk dengan Google sambil mengirim linkToken (POST /auth/google { idToken, linkToken })
  → backend: user hasil masuk == pemilik email di tiket?
        ya    → identitas GitHub disimpan ke akun itu, tiket ditandai terpakai
        tidak → 403 LINK_USER_MISMATCH
  → masuk GitHub berikutnya langsung ke akun yang sama
```

`linkToken` bisa dikirim lewat ketiga cara masuk: `/auth/login` (email), `/auth/google`, dan `/auth/github/authorize-url` (dibawa di state sampai callback).

### Alur GitHub (`GitHubAuthService`)

```
 App                         Backend                              GitHub
  │ buat codeVerifier acak (tetap di HP)                                    │
  │ POST /auth/github/authorize-url {codeChallenge} ─►│ tiket GITHUB_STATE (10 mnt) + challenge
  │◄──────────── { url } ─────────────│                                   │
  │ buka url di Custom Tab ───────────┼──────────────────────────────────►│ user login & setuju
  │                                   │◄── GET /auth/github/callback?code&state
  │                                   │ cek state, tukar code, logika 7 di atas
  │                                   │ buat tiket LOGIN_RESULT (2 mnt)
  │◄── redirect templateapp://auth/callback?ticket=XXX ───────────────────│
  │ POST /auth/github/exchange {ticket, codeVerifier} ─►│ hash(verifier) == challenge?
  │◄──────────── AuthResponse ────────│                                   │
```

- **State** mencegah serangan CSRF: callback hanya diterima kalau state-nya dibuat oleh backend kita dan belum pernah dipakai.
- **PKCE (`codeChallenge`/`codeVerifier`, sejak 26 Oktober 2026):** state saja tidak mengikat alur ke app yang
  memulainya. Tanpa PKCE: (1) app lain yang mendaftarkan skema `templateapp://` bisa menangkap tiket lalu menukarnya
  (akun diambil alih); (2) penyerang bisa mengirim URL callback hasil login GitHub-nya ke korban, sehingga app korban
  masuk ke akun penyerang (login CSRF); (3) URL "sambungkan GitHub" milik penyerang yang dibuka korban menyambungkan
  GitHub korban ke akun penyerang. Sekarang app membuat `codeVerifier` acak (`GitHubVerifierStore`, tidak pernah
  dikirim sebelum exchange), backend menyimpan `codeChallenge` = BASE64URL(SHA-256(verifier)) di tiket, dan kedua
  endpoint exchange menolak verifier yang tidak cocok (`TICKET_INVALID`). Kedua sisi diuji dengan contoh RFC 7636.
- **Client secret GitHub hanya ada di backend.** App tidak pernah melihatnya.
- **Kenapa deep link membawa tiket, bukan token?** URL deep link bisa terbaca app lain atau tercatat di riwayat. Tiket hanya berumur 2 menit, sekali pakai, dan baru ditukar menjadi token lewat request biasa.
- Kalau gagal, redirect berisi `?error=KODE`. Untuk penyambungan: `?error=ACCOUNT_LINK_REQUIRED&linkToken=...&methods=google`.
- `GitHubAuthService` sengaja **tidak** `@Transactional`. Setiap langkah punya transaksinya sendiri, jadi error di satu langkah bisa ditangkap lalu diubah menjadi redirect.

### Tiket sekali pakai (`AuthTicketService`)

| Jenis | Umur | Dibuat saat | Dipakai saat |
|---|---|---|---|
| `GITHUB_STATE` | 10 menit | `authorize-url` | callback GitHub |
| `LOGIN_RESULT` | 2 menit | callback GitHub berhasil | `/auth/github/exchange` |
| `LINK` | 10 menit | `ACCOUNT_LINK_REQUIRED` | login berikutnya yang membawa `linkToken` |
| `LINK_RESULT` | 2 menit | callback GitHub dari Pengaturan | `/users/me/identities/github/exchange` (JWT pemilik + verifier) |
| `GOOGLE_NONCE` | 5 menit | `POST /auth/google/nonce` | `GoogleTokenVerifier`: nonce di dalam ID token dicoret (transaksi sendiri, `consumeNow`) |

- Tiket yang kedaluwarsa lebih dari sehari dihapus tiap malam pukul 03.45 (`AuthTicketService.deleteExpired`).

- Sama seperti refresh token, yang disimpan hanya **hash** tiketnya.
- `issue` memakai `@Transactional(propagation = REQUIRES_NEW)`: tiket langsung tersimpan di transaksi tersendiri. Ini penting karena tiket LINK dibuat tepat sebelum service melempar `ACCOUNT_LINK_REQUIRED`. Tanpa transaksi tersendiri, error itu akan me-rollback tiketnya.

### Metode login terhubung (Pengaturan)

- `GET /users/me/identities`: daftar metode (`local`, `google`, `github`).
- `POST /users/me/identities/google` dan `.../github/authorize-url` + `.../github/exchange`: menyambungkan secara manual.
  GitHub baru tersambung saat app menukar `linkTicket` dari deep link dengan JWT user yang memulai dan verifier-nya
  (`LINK_USER_MISMATCH` jika tiket milik akun lain). Kecocokan email **tidak** diperlukan, karena user sudah membuktikan kepemilikan kedua akun dengan masuk ke keduanya (skenario 8: email GitHub berbeda atau privat).
- Ditolak dengan `IDENTITY_IN_USE` kalau akun Google/GitHub itu sudah dipakai akun lain, atau akun ini sudah punya Google/GitHub yang lain.
- `DELETE /users/me/identities/{provider}`: ditolak dengan `LAST_IDENTITY` kalau itu metode terakhir. Baris user dikunci (`findByIdForUpdate`) supaya dua request hapus yang bersamaan tidak sama-sama lolos.

---

## 8. Onboarding, mode, dan data dummy

### Peran dan mode

- **Peran** (`roles`) adalah apa yang **dimiliki** user. `creator` ada kalau user punya baris di `creator_profiles`, `provider` ada kalau punya baris di `provider_profiles`. Peran tidak disimpan sebagai kolom terpisah, tapi dihitung dari ada tidaknya profil (`UserService.toResponse`).
- **Mode** (`users.active_mode`) adalah dashboard yang sedang **dibuka**. Nilainya disimpan di server, jadi app membuka mode terakhir walaupun HP diganti.

```
Akun baru: onboardingCompleted=false, activeMode=creator, roles=[]
   │
   ├─ POST /users/me/onboarding/creator   (tombol "Mulai" ATAU "Lewati")
   │     → creator_profiles dibuat/diperbarui, onboardingCompleted=true, activeMode=creator
   │
   └─ POST /users/me/onboarding/provider  (juga dari menu "Jadi penyedia template" user lama)
         → provider_profiles dibuat (status active), onboardingCompleted=true, activeMode=provider
         → kedua kalinya: 409 PROVIDER_PROFILE_EXISTS
```

### Aturan beralih mode (`PATCH /users/me/active-mode`)

| Mode tujuan | Boleh jika | Kalau tidak |
|---|---|---|
| `creator` | Selalu. Dashboard ini juga dipakai tamu dan jadi tujuan saat provider ditangguhkan | – |
| `provider` | Punya profil provider **dan** status bukan `suspended` | `403 MODE_NOT_ALLOWED` |

Status provider hanya **`active`** (langsung setelah mengisi form, tanpa verifikasi) dan **`suspended`** (rem darurat). Perubahan status dilakukan lewat SQL, contohnya ada di README. Migrasi `V7` mengubah data lama `pending`/`approved`/`rejected` menjadi `active`. Kalau status berubah menjadi `suspended` saat `activeMode` masih `provider`, backend tidak mengubahnya diam-diam. App yang membaca `providerStatus = suspended` lalu membuka mode pembuat website dengan pesan (bagian 6.1 instruksi).

### Validasi form provider (`ProviderOnboardingRequest`)

Validasi ditulis sebagai anotasi di DTO, lalu dijalankan oleh `@Valid` di controller:

- `creatorName` wajib, maksimal 100
- `bio` maksimal 300
- `portfolioUrl` harus `http(s)://...` (`@Pattern`)
- `specialties` maksimal 10 item, masing-masing tidak kosong dan maksimal 50 (anotasi di **dalam** tipe generik: `List<@NotBlank @Size(max = 50) String>`)
- `agreedToTerms` harus `true` (`@AssertTrue`)

Semua pesan kesalahan dikirim dalam `fieldErrors`, supaya form di app bisa menandai field yang salah.

### Mencegah balapan (race condition)

`becomeProvider` mengambil user dengan `findByIdForUpdate` (kunci baris). Kalau dua request "daftar provider" datang bersamaan, request kedua menunggu sampai yang pertama selesai, lalu melihat profilnya sudah ada (`PROVIDER_PROFILE_EXISTS`). Tanpa kunci, keduanya bisa lolos pengecekan, dan request kedua berakhir dengan error database `500`.

### Data dummy (`DummyDataSeeder`)

- Class ini mengimplementasikan `ApplicationRunner`, yaitu kode yang dijalankan Spring sekali setelah app selesai start.
- `@Profile("dev")` membuatnya hanya aktif di laptop development, tidak pernah di production atau test.
- Seeder hanya berjalan kalau tabel `users` kosong, jadi data yang sudah ada tidak pernah tertimpa.
- Nama dibuat oleh Datafaker dari daftar nama Indonesia (Datafaker belum punya locale Indonesia), dengan `new Random(42)` supaya hasilnya selalu sama.
- Daftar akun dan password-nya ada di README bagian "Akun dummy".

---

## 9. Format error

Semua error berbentuk sama (`ErrorResponse`):

```json
{ "code": "VALIDATION_ERROR", "message": "Data tidak valid.", "fieldErrors": { "email": "Format email tidak valid" } }
{ "code": "USE_SOCIAL_LOGIN", "message": "Akun ini terdaftar dengan Google. Silakan masuk dengan Google.", "existingMethods": ["google"] }
{ "code": "ACCOUNT_LINK_REQUIRED", "message": "Email ini sudah terdaftar dengan Google. ...", "existingMethods": ["google"], "linkToken": "..." }
```

- `code`: dibaca oleh app untuk memilih pesan dan tindakan. Daftarnya ada di `ErrorCode.java`, lengkap dengan status HTTP-nya.
- `message`: pesan cadangan dalam Bahasa Indonesia.
- `fieldErrors` / `existingMethods` / `linkToken`: hanya muncul kalau relevan.

Cara kerjanya:
- Service melempar `new ApiException(ErrorCode.EMAIL_ALREADY_USED)`.
- `GlobalExceptionHandler` (`@RestControllerAdvice`) menangkap exception itu dan menulis `ErrorResponse` dengan status dari `ErrorCode`.
- Error tak terduga (bug) menjadi `500 INTERNAL_ERROR`. Detailnya hanya ditulis ke log server, tidak pernah dikirim ke app.
- Error 401 dari `SecurityConfig` terjadi **sebelum** controller, jadi ditulis sendiri oleh `unauthorizedEntryPoint` dengan bentuk yang sama.

---

## 10. Daftar endpoint

Coba semuanya di Swagger UI: http://localhost:8080/swagger-ui.html

| Method & path | Login? | Body | Hasil | Status |
|---|---|---|---|---|
| `POST /api/auth/register` | – | `{displayName, email, password}` | `201 AuthResponse` | ✅ Fase 02 |
| `POST /api/auth/login` | – | `{email, password, linkToken?}` | `AuthResponse` | ✅ Fase 02–03 |
| `POST /api/auth/refresh` | – | `{refreshToken}` | `AuthResponse` | ✅ Fase 02 |
| `POST /api/auth/logout` | – | `{refreshToken}` | `204` | ✅ Fase 02 |
| `GET /api/users/me` | ✔ | – | `UserResponse` | ✅ Fase 02 |
| `POST /api/auth/google/nonce` | – | – | `{nonce}` (maks 30/menit per IP) | ✅ 26 Okt 2026 |
| `POST /api/auth/google` | – | `{idToken, linkToken?}` | `AuthResponse` / `409 ACCOUNT_LINK_REQUIRED` | ✅ Fase 03 |
| `POST /api/auth/github/authorize-url` | – | `{linkToken?, codeChallenge}` | `{url}` | ✅ Fase 03 |
| `GET /api/auth/github/callback` | – | query `code`, `state`, `error` | `302` ke deep link | ✅ Fase 03 |
| `POST /api/auth/github/exchange` | – | `{ticket, codeVerifier}` | `AuthResponse` | ✅ Fase 03 |
| `GET /api/users/me/identities` | ✔ | – | `[{provider, email, createdAt}]` | ✅ Fase 03 |
| `POST /api/users/me/identities/google` | ✔ | `{idToken}` | daftar identitas | ✅ Fase 03 |
| `POST /api/users/me/identities/github/authorize-url` | ✔ | `{codeChallenge}` | `{url}` | ✅ Fase 03 |
| `POST /api/users/me/identities/github/exchange` | ✔ | `{ticket, codeVerifier}` | daftar identitas | ✅ 26 Okt 2026 |
| `DELETE /api/users/me/identities/{provider}` | ✔ | – | `204` / `409 LAST_IDENTITY` | ✅ Fase 03 |
| `POST /api/users/me/onboarding/creator` | ✔ | `{displayName, websitePurpose?, organizationName?}` | `UserResponse` | ✅ Fase 04 |
| `POST /api/users/me/onboarding/provider` | ✔ | `{creatorName, bio?, portfolioUrl?, specialties?, agreedToTerms}` | `UserResponse` / `409 PROVIDER_PROFILE_EXISTS` | ✅ Fase 04 |
| `PATCH /api/users/me/active-mode` | ✔ | `{mode}` | `UserResponse` / `403 MODE_NOT_ALLOWED` | ✅ Fase 04 |
| `GET /api/providers/me/dashboard?period=7d\|30d` | ✔ provider | – | Beranda: perlu tindakan, ringkasan, tren, populer | ✅ Fase 11 |
| `GET /api/providers/me/stats/downloads?period=` | ✔ provider | – | `[{date, count}]` | ✅ Fase 11 |
| `GET /api/providers/me/templates?folder=&status=&category=&sort=&q=&page=` | ✔ provider | – | daftar + jumlah per status; `folder` kosong = semua, `root` = tanpa folder, id = isi folder | ✅ Fase 11, folder 13 Okt 2026 |
| `GET` / `POST /api/providers/me/template-folders` | ✔ provider | `{name}` | daftar folder (+ jumlah template) / folder baru (201) | ✅ 13 Okt 2026 |
| `PATCH` / `DELETE /api/providers/me/template-folders/{id}` | ✔ provider | `{name}` | ganti nama / hapus (204, isi kembali ke halaman utama) | ✅ 13 Okt 2026 |
| `PUT /api/providers/me/templates/{id}/folder` | ✔ provider | `{folderId\|null}` | 204; pindahkan ke folder / keluarkan | ✅ 13 Okt 2026 |
| `GET /api/providers/me/templates/{id}` | ✔ provider | – | detail + pengecekan terakhir | ✅ Fase 11 |
| `GET` / `PATCH /api/providers/me/profile` | ✔ provider | `{creatorName, bio?, portfolioUrl?, specialties?}` | profil + ringkasan | ✅ Fase 11 |
| `POST /api/templates/{id}/events` | – (tamu boleh) | `{type, projectId?, installId, occurredAt}` | `202` | ✅ Fase 11 |
| `GET /api/templates/{id}/checks/latest` | ✔ pemilik | – | hasil pengecekan | ✅ Fase 11 |
| `GET /api/notifications` · `/unread-count` · `PATCH /{id}/read` | ✔ | – | notifikasi | ✅ Fase 11 |
| `DELETE /api/dev/demo-templates` | – (profile dev saja) | – | `204` | ✅ Fase 11 |
| `GET /api/templates?category=&q=&sort=popular\|newest&page=&size=` | – (tamu boleh) | – | galeri: template tayang dari provider aktif + nama kreator + jumlah download | ✅ Fase 13 |
| `PATCH /api/users/me` | ✔ | `{displayName}` | `UserResponse` | ✅ Fase 13, diganti di W1 (dulu `/creator-profile`) |

Bentuk respons:

```json
// AuthResponse
{ "accessToken": "eyJ...", "refreshToken": "q3V...", "expiresIn": 900, "isNewUser": true, "user": { ... } }

// UserResponse
{ "id": "uuid", "displayName": "Aris", "email": "aris@mail.com", "avatarUrl": null,
  "activeMode": "creator", "onboardingCompleted": false,
  "roles": [], "providerStatus": null, "creatorProfile": null }
```

`roles` berisi `"creator"` kalau user punya `creator_profiles`, dan `"provider"` kalau punya `provider_profiles`. Sebelum onboarding, isinya kosong.

---

## 11. Test

Jalankan semua test dengan `cd backend && ./mvnw test` (Docker harus aktif).

| Jenis | Contoh | Ciri | Kecepatan |
|---|---|---|---|
| Unit test | `JwtServiceTest`, `GlobalExceptionHandlerTest` | Tanpa Spring penuh, tanpa database; objek dibuat manual | Sangat cepat |
| Unit test + mock | `AccountLinkingServiceTest` | Repository diganti **mock Mockito** (`@Mock`), jadi yang diuji hanya logika keputusan | Sangat cepat |
| Unit test + server palsu | `GitHubOAuthClientTest` | `MockRestServiceServer` meniru balasan GitHub, tanpa internet | Cepat |
| Integration test | `AuthFlowIntegrationTest`, `SocialAuthIntegrationTest`, `OnboardingIntegrationTest`, `DummyDataSeederTest`, `FlywayMigrationTest` | `@SpringBootTest` + PostgreSQL asli di Docker (Testcontainers) | Lebih lambat (start app + container) |

- `TestcontainersConfiguration` menyalakan container `postgres:18`. `@ServiceConnection` otomatis mengarahkan app ke container itu, jadi database laptop tidak tersentuh.
- `@ActiveProfiles("test")` membaca `src/test/resources/application-test.yml`, yang berisi JWT secret khusus test.
- Integration test memakai `MockMvc` untuk mengirim request HTTP palsu ke controller tanpa membuka port sungguhan.
- Setiap test auth memakai email acak (`uniqueEmail()`), jadi data antar-test tidak bentrok.
- `SocialAuthIntegrationTest` memakai `@MockitoBean GoogleTokenVerifier` (diganti total oleh mock) dan `@MockitoSpyBean GitHubOAuthClient` (objek asli, hanya `fetchProfile` yang dipalsukan). Dengan begitu, seluruh alur berjalan nyata tanpa menghubungi Google atau GitHub.

- `DummyDataSeederTest` memakai `@SpringBootTest(properties = "test.context=seeder")`. Properti yang berbeda membuat Spring menyiapkan context baru dengan database container sendiri, jadi tabel `users` dijamin kosong. Seeder dibuat manual (`new DummyDataSeeder(...)`) karena bean aslinya hanya ada di profile dev, lalu dijalankan di dalam `TransactionTemplate`.

**Mock vs spy:** mock adalah objek palsu yang semua method-nya kosong kecuali yang diatur dengan `when(...)`. Spy adalah objek asli yang hanya sebagian method-nya diganti dengan `doReturn(...)`.

---

## 12. Resep: menambah endpoint baru

Contoh: `GET /api/users/me/sessions` (daftar perangkat yang sedang login).

1. **DTO respons** di `user/dto/`: `record SessionResponse(UUID id, String deviceName, Instant createdAt)`.
2. **Repository**: tambah method di `RefreshTokenRepository`, mis. `List<RefreshToken> findByUserIdAndRevokedAtIsNull(UUID userId)`. Spring Data membuat query-nya dari nama method.
3. **Service**: method `@Transactional(readOnly = true)` yang memanggil repository lalu mengubah Entity → DTO.
4. **Controller**: `@GetMapping("/sessions")` di `UserController`, ambil user lewat `currentUser.id()`.
5. **Keamanan**: path di luar `/api/auth/**` otomatis wajib login. Tidak perlu mengubah `SecurityConfig`.
6. **Error**: untuk aturan yang dilanggar, lempar `ApiException` dengan `ErrorCode` yang sesuai (tambahkan kode baru di `ErrorCode` kalau perlu).
7. **Test**: tambah skenario di integration test, lalu jalankan `./mvnw test`.
8. **Swagger**: beri `@Operation(summary = "...")` supaya endpoint terbaca jelas.

Kalau butuh kolom atau tabel baru, buat migrasi `V7__...sql` terlebih dahulu, lalu sesuaikan Entity-nya.

---

## 13. Struktur app Android

```
android/
├── gradle/libs.versions.toml     ← daftar versi semua library (version catalog)
├── build.gradle.kts              ← plugin tingkat project
├── gradle.properties             ← memori Gradle 2 GB, configuration cache
└── app/
    ├── build.gradle.kts          ← SDK, BuildConfig (API_BASE_URL, GOOGLE_WEB_CLIENT_ID), dependency
    └── src/
        ├── main/                 ← kode & resource app (debug dan rilis)
        │   ├── java/com/aris/templateapp/
        │   │   ├── TemplateApp.java        @HiltAndroidApp
        │   │   ├── MainActivity.java       satu-satunya Activity
        │   │   ├── core/di/                NetworkModule, AppModule, RefreshClient
        │   │   ├── core/network/           AuthInterceptor, TokenAuthenticator, ApiErrorParser
        │   │   ├── core/storage/           TokenStorage, SessionStore
        │   │   ├── core/util/              Resource, Event, AppExecutors
        │   │   ├── data/model/             User, UserRole, ProviderStatus, LoginMethod, ApiError
        │   │   ├── data/remote/api|dto/    interface Retrofit + bentuk JSON
        │   │   ├── data/mapper/            UserMapper (DTO → model)
        │   │   └── ui/                     layar (Fragment) per fitur + ui/common
        │   ├── res/                        layout, values, font, drawable, navigation, ...
        │   └── assets/licenses/            lisensi font Plus Jakarta Sans (OFL)
        ├── debug/                ← hanya ikut di build debug: katalog komponen, izin HTTP localhost
        └── test/                 ← unit test JVM (./gradlew testDebugUnitTest)
```

### Satu Activity, banyak Fragment

`MainActivity` hanya berisi `NavHostFragment`. Setiap layar adalah **Fragment**, dan perpindahan antarlayar diatur oleh **Navigation Component** lewat `res/navigation/nav_graph.xml`. Keuntungannya, animasi, tombol kembali, dan pengiriman data antarlayar ditangani di satu tempat.

### Pola MVVM

```
Fragment (tampilan)  ──mengamati──►  LiveData<Resource<T>>  ◄──diisi──  ViewModel
     │                                                                     │
     └── klik tombol ─────────────── memanggil method ────────────────────►│
                                                                           ▼
                                                              Repository (Fase 06+)
                                                               ├─ Retrofit (backend)
                                                               └─ TokenStorage / SessionStore
```

- **Fragment** hanya menampilkan data dan meneruskan klik. Tidak ada logika bisnis di sini.
- **ViewModel** menyimpan state layar. State ini tetap ada walau HP diputar (Fragment dibuat ulang, ViewModel tidak). ViewModel **tidak boleh** menyimpan View, Fragment, atau Context Activity, supaya tidak bocor memori.
- **`Resource<T>`** membungkus status `LOADING` / `SUCCESS` / `ERROR`, jadi setiap layar menangani tiga keadaan itu dengan cara yang sama.
- **`Event<T>`** dipakai untuk hal yang hanya boleh terjadi sekali (pindah layar, snackbar). Tanpa ini, LiveData akan mengirim ulang nilai yang sama saat layar dibuat ulang.

### ViewBinding

Setiap layout `fragment_xxx.xml` otomatis punya class `FragmentXxxBinding` berisi semua View ber-`id`, jadi tidak perlu `findViewById`. Di Fragment, binding **wajib di-null-kan di `onDestroyView()`**. View Fragment bisa dihancurkan (mis. saat pindah layar) sementara Fragment-nya masih hidup di back stack. Kalau binding tidak di-null-kan, View lama tetap tertahan di memori.

### Hilt (dependency injection)

- `@HiltAndroidApp` di `TemplateApp` menyalakan Hilt. `@AndroidEntryPoint` di Activity/Fragment membuat field `@Inject` diisi otomatis.
- Class milik kita cukup diberi `@Inject` di konstruktornya (mis. `TokenStorage`).
- Objek dari library (Retrofit, OkHttp, Gson) dibuat di **module** (`NetworkModule`, `AppModule`) dengan method `@Provides`.
- `@Singleton` berarti hanya ada satu objek selama app hidup.

---

## 14. Tema dan token desain

Semua nilai desain didefinisikan **sekali** di `res/values/` lalu dipakai lewat nama. Layout tidak menulis kode warna, ukuran, atau teks langsung.

| File | Isi |
|---|---|
| `values/colors.xml` + `values-night/colors.xml` | Token warna terang & gelap dengan **nama yang sama**. Android memilih otomatis sesuai mode HP |
| `values/dimens.xml` | Spasi (kelipatan 4dp), radius, tinggi tombol, ukuran teks |
| `values/type.xml` | `TextAppearance.App.Display/Headline/Title/Body/BodySmall/Label/Button` |
| `values/styles.xml` | Gaya komponen: `Widget.App.Button` (+ `.Outlined`, `.Text`), `TextInputLayout`, `Card`, `Chip`, `Toolbar`, `Badge`, dll. |
| `values/themes.xml` | `Theme.App`: memetakan token ke atribut Material 3 dan memasang style komponen sebagai default |
| `color/selector_*.xml` | Warna yang berubah sesuai keadaan (terpilih, fokus, nonaktif) |
| `font/` | Plus Jakarta Sans (Regular, Medium, SemiBold, Bold, ExtraBold) + keluarga font `plus_jakarta_sans.xml` |
| `drawable/ic_*.xml` | Ikon Material Symbols Rounded (warna otomatis mengikuti `?attr/colorOnSurface`) |

Cara tema bekerja: `Theme.App` menetapkan, misalnya, `materialButtonStyle = Widget.App.Button`. Akibatnya setiap `<Button>` di layout otomatis menjadi tombol utama biru berbentuk pil. Untuk varian lain cukup tulis `style="@style/Widget.App.Button.Outlined"`.

- **Mode gelap:** parent tema `Theme.Material3.DayNight` + warna dari `values-night/`. Warna ikon status bar diatur `EdgeToEdge.enable()`.
- **Edge-to-edge:** mulai Android 15, konten digambar sampai ke balik status bar. `MainActivity` menambahkan padding seukuran status bar, navigation bar, dan keyboard (`WindowInsetsCompat`).
- **Font per ketebalan:** setiap `TextAppearance` menunjuk file font langsung (`@font/plus_jakarta_sans_semibold`), karena memilih ketebalan dari satu keluarga font baru didukung penuh mulai Android 9, sedangkan minSdk kita 8.0.
- **Jangan pasang `android:fontFamily` di tema.** Atribut tema dibaca TextView seolah-olah ditulis di layout, sehingga menimpa font dari `textAppearance` (judul ExtraBold tampil Regular). Tema memakai `android:textAppearance = TextAppearance.App.Default` untuk TextView yang tidak menulis textAppearance sendiri (ditemukan saat revisi R2).
- **Palet (revisi OrgSpace, R2):** "Biru Semangat": `color_primary` biru `#3B5BFD` untuk tombol & elemen aktif, `color_accent` kuning `#FFC531` untuk sorotan (badge "Segera hadir", avatar, badge jumlah), latar sedikit kebiruan. Mode gelap memakai biru malam (`#0E1230`), bukan hitam.
- **Katalog komponen** (`src/debug/.../ComponentCatalogActivity`): satu layar berisi semua token dan komponen, ditambah tombol ganti terang/gelap. Pakai katalog ini untuk memeriksa perubahan desain.

---

## 15. Jaringan: Retrofit, token, dan refresh otomatis

```
UserApi.me()  ──►  OkHttpClient
                     ├─ AuthInterceptor: tempel "Authorization: Bearer <access token>"
                     │                   (kecuali /api/auth/...)
                     ▼
                  backend ──► 200 ✔
                     │
                     └─► 401 ──► TokenAuthenticator (synchronized)
                                   ├─ token sudah diganti thread lain? → ulangi dengan token terbaru
                                   ├─ POST /auth/refresh (lewat client TERPISAH)
                                   │     ✔ simpan token baru → ulangi request (user tidak sadar)
                                   │     ✘ 401/400 → hapus sesi + event "sesi berakhir"
                                   └─ offline → biarkan sesi, request gagal sebagai error jaringan
```

- **Retrofit** mengubah interface Java (`@GET("users/me") Call<UserDto> me()`) menjadi request HTTP. Gson mengubah JSON ↔ DTO.
- **Kenapa `synchronized`?** Refresh token dirotasi di backend (dipakai sekali). Kalau dua request sama-sama me-refresh dengan token yang sama, request kedua dianggap pencurian dan semua sesi dicabut. Dengan `synchronized`, request kedua menunggu, lalu memakai token yang sudah diperbarui request pertama.
- **Kenapa client terpisah (`@RefreshClient`)?** Kalau `/auth/refresh` sendiri membalas 401 dan lewat client yang sama, authenticator akan terpanggil lagi tanpa akhir.
- **`ApiErrorParser`** mengubah kegagalan menjadi `ApiError`: `ErrorResponse` JSON → `code` dari backend; `IOException` → `NETWORK_ERROR`; lainnya → `UNKNOWN_ERROR`. Layar memilih teks dari `strings.xml` berdasarkan `code`.
- **DTO vs model:** `data/remote/dto` mengikuti bentuk JSON persis. `data/model` adalah bentuk yang enak dipakai UI (enum, Set). `UserMapper` menjadi jembatan keduanya, jadi kalau JSON berubah, cukup mapper yang diubah.
- **R8 (build rilis)** mengganti nama field menjadi pendek (a, b, c). Gson bergantung pada nama field, karena itu `keepRules/rules.keep` menjaga nama field di paket `dto`.

---

## 16. Penyimpanan sesi di HP

| Class | Isi | Cara simpan |
|---|---|---|
| `TokenStorage` | access token & refresh token | **Terenkripsi** AES-GCM; kuncinya di **Android Keystore**; hasilnya di SharedPreferences `secure_tokens` |
| `SessionStore` | salinan user terakhir (JSON `UserDto`), mode terakhir, penanda intro sudah dilihat, event "sesi berakhir" | SharedPreferences `session` (tidak rahasia) |

**Android Keystore:** area aman milik sistem. Kunci AES dibuat di sana dan tidak pernah bisa dibaca keluar, bahkan oleh app kita sendiri. App hanya bisa meminta Keystore untuk mengenkripsi atau mendekripsi. Akibatnya, kalau seseorang menyalin file `secure_tokens.xml` ke HP lain, isinya tidak bisa dibuka.

- **AES-GCM** butuh IV (angka acak sekali pakai) yang berbeda setiap enkripsi. IV disimpan bersama hasil enkripsi (`iv:ciphertext` dalam Base64).
- Kalau dekripsi gagal (kunci hilang, data rusak), token dihapus dan user dianggap belum login. App tidak crash.
- **Backup:** `allowBackup="false"`, dan `data_extraction_rules.xml` mengecualikan `secure_tokens.xml` dari backup cloud dan pemindahan antar-HP, karena token itu tidak bisa dibuka di HP lain.
- **Salinan user** dipakai supaya app tetap bisa dibuka saat offline (skenario 12 bagian 13.2). Data ini disimpan dalam bentuk DTO, karena nama field DTO dijaga tetap sama oleh aturan R8.

---

## 17. Saat app dibuka: splash, layar awal, intro, dashboard

### Urutan kejadian

```
Ikon app diketuk
  → Splash sistem (Theme.App.Starting: latar + ikon jendela browser)
  → MainActivity.onCreate
       installSplashScreen()  ← sebelum super.onCreate (splash tidak ditahan)
       super.onCreate()
  → nav_graph mulai di StartupFragment: animasi loading pahlawan (HeroLoading)
       lingkaran berputar → berubah jadi pahlawan → terbang di tempat
       StartupViewModel memutuskan layar pertama (+ prefetch Beranda provider, lihat di bawah)
       keputusan siap & animasi sudah tampil ≥ loading_min_duration_ms
       → pahlawan melaju ke kanan; begitu keluar layar (frame 180) → navigate(...) dengan enterAnim slide_up_in
         (dashboard naik dari tepi bawah layar, 700 ms)
         + popUpTo: StartupFragment dibuang dari back stack
  → Intro / Dashboard Pembuat Website / Dashboard Provider (mode terakhir)
```

**Animasi layar awal (permintaan Aris).** Sebelumnya splash sistem ditahan sampai keputusan siap. Sekarang splash dilepas langsung, lalu `StartupFragment` menampilkan animasi loading tiga bagian dari `HeroLoading`. Animasi perpindahan ke dashboard didefinisikan di action `nav_graph.xml` (`app:enterAnim="@anim/slide_up_in"`, `app:exitAnim="@anim/fade_out"`).

**Prefetch Beranda provider.** Kalau tujuannya Dashboard Provider, `StartupViewModel` langsung mengambil data Beranda (`ProviderRepository.prefetchDashboard`) selagi animasi masih berjalan. `ProviderDashboardViewModel` memakai data itu lewat `takePrefetchedDashboard()` (sekali pakai, maksimal 30 detik), sehingga Beranda tidak menampilkan loading untuk kedua kalinya.

### Keputusan layar pertama (bagian 6.1)

`StartupViewModel` mengurus urutan pengecekan, sedangkan `StartupDecision.forUser(user)` adalah **fungsi murni** (tanpa Android) yang memutuskan tujuan. Karena murni, keputusan ini bisa diuji dengan unit test biasa (`StartupDecisionTest`).

```
intro belum pernah dilihat?             → Intro
tidak ada token?                         → Dashboard Pembuat Website (tamu)
ada token → GET /users/me (thread latar)
    berhasil                             → forUser(user terbaru)
    gagal 401 & refresh gagal            → sesi sudah dihapus TokenAuthenticator → tamu
    offline / server error               → forUser(salinan user di HP)
forUser:
    onboarding belum selesai             → Pilih peran (Fase 09; sementara ke Dashboard Pembuat Website)
    mode provider & punya peran provider
        bukan suspended                  → Dashboard Provider
        suspended                        → Dashboard Pembuat Website + banner "ditangguhkan"
    selain itu                           → Dashboard Pembuat Website
```

**Kenapa ViewModel milik Activity?** `MainActivity` (untuk menahan splash) dan `StartupFragment` (untuk pindah layar) harus melihat keputusan yang **sama**. `new ViewModelProvider(requireActivity())` di Fragment mengambil objek ViewModel yang sama dengan milik Activity.

### Navigasi tanpa Safe Args

Pindah layar memakai ID aksi di `nav_graph.xml` (`R.id.action_startup_to_intro`), dan argumen dikirim lewat `Bundle` (`CreatorDashboardFragment.args(...)`). Plugin Safe Args (yang membuat class `...Directions`) tidak dipakai karena tidak ada di daftar library project.

### Intro

- `ViewPager2` + `IntroAdapter`. ViewPager2 memakai Adapter yang sama seperti RecyclerView, dan setiap halaman adalah satu item.
- Indikator halaman berupa titik yang dibuat dari kode. Titik aktif berbentuk pil panjang lewat selector `bg_page_dot` dengan `state_selected`.
- Di halaman terakhir, tombol "Lanjut" berubah menjadi "Mulai" dan "Lewati" disembunyikan.
- Penanda `intro_seen` disimpan di `SessionStore`, sehingga intro hanya muncul sekali.

### Dashboard "Segera hadir"

- `CurrentUserViewModel` membaca salinan user di HP setiap kali layar tampil (`onStart`). Kalau hasilnya null, user adalah tamu.
- `AppBarAccount` mengatur sisi kanan app bar: tombol **Masuk** untuk tamu, atau **avatar** (huruf depan nama, area sentuh 48dp) untuk user yang sudah login.
- Dashboard Pembuat Website masih "Segera hadir". Dashboard Provider sudah berisi data sungguhan sejak Fase 12 (bab 22).
- Status provider hanya `active` dan `suspended`. Provider yang `suspended` tidak pernah masuk Dashboard Provider: `StartupDecision` membukakan Dashboard Pembuat Website dengan `StatusBannerView` merah "Mode provider dinonaktifkan. Hubungi admin untuk informasi lebih lanjut."

### Animasi Lottie

- File `res/raw/*.json` dibuat oleh skrip `android/tools/generate_lottie.py` dari bentuk sederhana (garis, kotak, lingkaran). Gayanya garis biru + isian kuning, dan bukan aset milik pihak lain.
- Efek "menggambar garis" memakai **trim path**: bagian garis yang terlihat dianimasikan dari 0% sampai 100%.
- Setiap garis/isian di JSON diberi nama `stroke-primary`, `stroke-accent`, `fill-primary`, atau `fill-accent`. `LottieTint.apply(view)` mencari elemen bernama itu (`KeyPath("**", nama)`) dan mewarnainya dengan `color_primary` / `color_accent` lewat *dynamic properties*, jadi animasi ikut tema terang/gelap.
- Intro 3 halaman (revisi OrgSpace): `intro_home` (rumah + bendera di jendela browser), `intro_team` (tiga pengurus terhubung), `intro_period` (kalender berganti, website tetap).
- Animasi disembunyikan dari pembaca layar (`importantForAccessibility="no"`) karena hanya berfungsi sebagai hiasan.
- **Animasi loading** (`loading.json`, dipakai `StateView.showLoading()` di semua layar yang memuat data) berupa **sosok pahlawan berjubah yang sedang terbang** (permintaan Aris; awalnya pesawat kertas). Sosoknya umum, bukan Superman atau tokoh berhak cipta lain: tanpa logo, tanpa kostum khas. Anggota badan digambar sebagai garis tebal berujung bulat, kepala dan kepalan tangan berupa lingkaran penuh, dan jubah berisi abu-abu tipis (`fill(30)`) yang berkibar lewat **path yang dianimasikan** (`animated_line()`: titik-titik jubah berpindah antar-keyframe). Sosok melayang naik-turun sambil sedikit miring, sementara 4 garis angin mengalir ke belakang sambil muncul lalu memudar. Gerakan garis angin ditulis sebagai fungsi waktu lalu "dicuplik" setiap 2 frame (`sampled()` di skrip), dan panjang animasi (120 frame) habis dibagi siklus angin (40 frame) dan kibaran jubah (30 frame), sehingga perulangannya mulus tanpa patahan. Contohnya bisa dilihat terus-menerus di app **Katalog komponen** (bagian paling bawah).
- **Tiga bagian: pembuka, ulang, penutup** (permintaan Aris). Isi `loading.json`: frame 0–45 lingkaran berputar yang berubah menjadi pahlawan (lingkaran mengecil dan memudar, pahlawan membesar dari 0% ke 120%); frame 45–165 terbang di tempat (diulang); frame 165–195 melaju ke kanan keluar layar disertai garis laju. `HeroLoading` memutar bagian-bagian itu dengan `setMinAndMaxFrame` + `setRepeatCount`. Saat data siap, `StateView.hide(content, bind)` memutar penutup lalu menaikkan isi layar dari bawah (`HeroLoading.slideUpIn`). Kalau pembuka belum selesai, penutup diputar tepat setelahnya agar tidak ada lompatan gambar.
- **Animasi hanya untuk proses yang lama** (permintaan Aris). Saat **masuk app**, layar awal selalu menampilkan animasi pahlawan minimal `loading_min_duration_ms` (2000 ms). **Di dalam app** (`StateView`: Beranda/Profil provider, detail template), animasi baru ditampilkan jika data belum datang setelah `loading_show_delay_ms` (600 ms). Proses cepat, misalnya membuka detail template dari "Perlu tindakan", langsung menampilkan isi tanpa animasi. Jika animasi sempat tampil, ia ditahan minimal `loading_min_visible_ms` (1000 ms) agar tidak berkedip, lalu pahlawan melaju dan isi layar naik dari bawah. Semua jeda memakai `postDelayed` dan dibatalkan di `onDetachedFromWindow`, sehingga tidak ada kode yang berjalan untuk layar yang sudah ditutup. Muat ulang diam-diam tidak memakai loading.

---

## 18. Masuk & daftar dengan email

### Alur satu kali tekan "Masuk"

```
LoginFragment ── klik ──► AuthViewModel.login(email, password)
                              │ 1. AuthFormValidator (di HP, tanpa jaringan) → error per field? berhenti
                              │ 2. loading = true, tombol nonaktif ("Memuat…")
                              ▼  thread latar (AppExecutors.networkIO)
                          AuthRepository.login → POST /auth/login
                              ├─ berhasil: TokenStorage.saveTokens + SessionStore.saveUser
                              │            → success (Event) → PostLoginNavigator
                              └─ gagal:    failure (Event) → AuthFormBinder.showFailure
```

- **Validasi dua lapis.** HP memeriksa dulu (cepat, tanpa internet), lalu backend memeriksa lagi (wajib, karena request bisa saja dikirim tanpa lewat app). Aturan keduanya sama: email valid, password 8–72 karakter.
- **Event untuk sukses/gagal.** Kalau HP diputar, layar dibuat ulang dan mengamati LiveData lagi. Dengan `Event`, snackbar error dan perpindahan layar tidak terjadi dua kali.
- **Mencegah klik ganda.** Selama `loading`, request baru diabaikan dan tombol dinonaktifkan.
- **Coba lagi.** ViewModel menyimpan request terakhir (`Supplier`), jadi tombol "Coba lagi" di snackbar cukup memanggil `retry()`.

### Pesan error (bagian 6.2) — `ErrorMessages`

| `code` dari backend / app | Ditampilkan |
|---|---|
| `INVALID_CREDENTIALS` | "Email atau password salah." |
| `USE_SOCIAL_LOGIN` | "Akun ini terdaftar dengan {Google/GitHub}. Silakan masuk dengan {metode}." (nama metode dari `existingMethods`) |
| `EMAIL_ALREADY_USED` | "Email sudah terdaftar. Silakan masuk." |
| `NETWORK_ERROR` (dibuat app) | "Tidak ada koneksi. Periksa internet lalu coba lagi." + tombol **Coba lagi** |
| `VALIDATION_ERROR` + `fieldErrors` | Pesan langsung di bawah input yang salah |
| lainnya | Pesan dari server, atau "Terjadi kesalahan…" |

### Setelah berhasil — `PostLoginNavigator`

Tujuan dipilih dengan aturan yang **sama** seperti saat app dibuka (`StartupDecision.forUser`). User yang terakhir memakai mode provider langsung masuk ke Dashboard Provider. Semua layar sebelumnya dibuang (`setPopUpTo(nav_graph, true)`), jadi tombol kembali tidak membuka layar Masuk lagi. Dashboard lalu membaca ulang user (`onStart`), sehingga tombol Masuk berganti menjadi avatar.

### Tombol Google & GitHub

- Logo asli: "G" empat warna dari pedoman branding Google (warnanya tidak boleh diubah, jadi `iconTint="@null"`), dan logo GitHub dari Primer Octicons (satu warna, ikut warna teks tombol).
- Di layar Masuk, kedua tombol ada **di atas** form email (bagian 6.2). Di layar Daftar, letaknya **di bawah** sebagai alternatif.
- Aksi tombolnya dijelaskan di bab 19.

### Snackbar

`Widget.App.Snackbar` membalik warna: latarnya `color_foreground` (biru tua), teksnya `color_background`, dan tombol aksinya kuning `color_accent`. Dengan begitu snackbar tetap kontras di mode terang maupun gelap.

---

## 19. Login Google & GitHub di Android

### Google (Credential Manager)

```
Tombol Google → GoogleSignInHelper.signIn(activity)
   → CredentialManager menampilkan lembar "pilih akun Google" milik sistem
   → GetSignInWithGoogleOption(serverClientId = GOOGLE_WEB_CLIENT_ID)
   → hasil: GoogleIdTokenCredential.getIdToken()
   → AuthViewModel.signInWithGoogle(idToken) → POST /auth/google
```

- `serverClientId` **wajib** berupa Client ID tipe **Web**. Google memasukkannya ke `aud` (audience) idToken, dan backend hanya menerima idToken dengan audience yang sama.
- Client **Android** (package + SHA-1) tidak ditulis di kode. Google memakainya untuk memastikan permintaan datang dari APK yang ditandatangani kunci terdaftar. Karena itu, setiap laptop developer perlu didaftarkan SHA-1-nya (lihat `panduan-kolaborator.md` bagian 7).
- User menutup lembar pilih akun → `GetCredentialCancellationException` → app diam saja, tanpa pesan error.

### GitHub (Custom Tabs + deep link)

```
Tombol GitHub → GitHubVerifierStore.startFlow() → POST /auth/github/authorize-url { codeChallenge } → { url }
   → GitHubSignInHelper.open(url): Custom Tab (Chrome di dalam app)
   → user login GitHub → GitHub memanggil backend (localhost:8080 lewat adb reverse)
   → backend redirect ke templateapp://auth/callback?ticket=...
   → Android membuka MainActivity (intent-filter deep link, launchMode singleTask → onNewIntent)
   → MainActivity → AuthDeepLinks.publish(uri) → layar Masuk/Daftar → AuthViewModel.onGitHubCallback
   → POST /auth/github/exchange { ticket, codeVerifier } → masuk
   (Pengaturan → sambungkan GitHub: deep link ?linkTicket=... → POST /users/me/identities/github/exchange)
```

- **Intent filter** di `AndroidManifest.xml` (`scheme="templateapp" host="auth" path="/callback"`, kategori `BROWSABLE`) membuat browser boleh membuka app lewat alamat itu.
- **`singleTask`** membuat Activity yang sudah terbuka dipakai ulang. Deep link datang lewat `onNewIntent`, sehingga Custom Tab otomatis tertutup dan tidak ada Activity ganda.
- **`AuthDeepLinks`** (singleton) menyimpan deep link di LiveData. Layar yang sedang tampil langsung menerimanya, dan layar yang baru tampil setelah deep link datang juga tetap menerimanya. `Event` memastikan deep link diproses sekali saja.

### Penyambungan akun di app (`LinkAccountDialog`)

```
Backend: 409 ACCOUNT_LINK_REQUIRED { linkToken, existingMethods: ["google"] }
      atau deep link ?error=ACCOUNT_LINK_REQUIRED&linkToken=...&methods=google
  → AuthViewModel memancarkan LinkRequest(linkToken, existingMethods, newMethod)
  → LinkAccountDialog: "Email ini sudah terdaftar dengan Google. Masuk dengan Google untuk menyambungkan akun GitHub."
  → user pilih "Masuk dengan Google" → pendingLink disimpan + banner info di layar
  → login Google berikutnya otomatis membawa linkToken → backend menyambungkan GitHub ke akun itu
```

- `linkToken` hanya dikirim kalau metode yang dipakai termasuk `existingMethods` (`AuthViewModel.linkTokenFor`).
- Kalau metode lama adalah **email + password**: di layar Masuk, user cukup mengisi form. Di layar Daftar, app pindah ke layar Masuk dengan membawa `linkToken` sebagai argumen.
- Dialog berupa `DialogFragment` yang mengambil `AuthViewModel` milik layar induk (`requireParentFragment()`), sehingga tetap tampil saat HP diputar.

### `adb reverse` saat pengembangan

Login GitHub memakai **dua** jalur ke backend lewat `adb reverse`: app (`/auth/github/authorize-url`, `/exchange`) **dan** Custom Tab (callback dari GitHub). Kalau `adb reverse` hilang, app menampilkan "Tidak ada koneksi", padahal internet HP lancar. Skrip `android/tools/keep-adb-reverse.sh` (Windows: `.ps1`) memasangnya ulang setiap 3 detik ke semua sambungan HP.

---

## 20. Onboarding, menu profil, pengaturan, keluar

### Peta layar

```
Startup ──(onboarding belum selesai)──► Pilih peran ─┬─► Form pembuat website ─(Mulai/Lewati)─► Dashboard Pembuat Website
                                                     └─► Form provider ─(Kirim)─────────────► Dashboard Provider (langsung aktif)

Dashboard ── avatar ──► tab Profil (sejak Fase 14; sebelumnya bottom sheet menu profil)
                          ├─ Beralih ke mode …            (hanya jika punya dua peran)
                          ├─ Jadi penyedia template        (hanya jika belum provider) ─► Form provider
                          ├─ Pengaturan ─► Metode login terhubung (sambungkan / lepaskan)
                          └─ Keluar ─► Dashboard Pembuat Website (tamu)
```

### `HomeNavigator`: satu aturan "pulang"

Setelah masuk, onboarding, beralih mode, atau keluar, app memanggil `HomeNavigator.navigateHome(fragment, user)`. Tujuannya dipilih dengan `StartupDecision.forUser(user)`, aturan yang sama seperti saat app dibuka. Kalau `user` null, artinya tamu. Semua layar sebelumnya dibuang dari back stack, sehingga tombol kembali tidak membuka form yang sudah selesai.

### Onboarding

- `OnboardingViewModel` dipakai oleh kedua form. Nama diisi otomatis dari salinan user di HP (nama dari Google/GitHub/daftar).
- `OnboardingFormValidator` memakai aturan yang **sama** dengan backend: nama ≤ 100, bio ≤ 300, URL harus `http(s)://`, persetujuan wajib.
- Tombol **Lewati** memanggil endpoint yang sama dengan **Mulai**, tapi hanya mengirim nama. Field `null` tidak dikirim oleh Gson.
- Chip tujuan website memakai `singleSelection`, sedangkan chip keahlian bisa dipilih lebih dari satu. Teks chip keahlian dikirim apa adanya.

### Menu profil (`ProfileSheet`, sudah dihapus di Fase 14)

> Sejak Fase 14, isi menu ini pindah ke **tab Profil** di kedua dashboard (bab 22 & 24), sesuai keputusan Aris. Penjelasan di bawah tetap disimpan sebagai catatan belajar.

- Berupa `BottomSheetDialogFragment` yang dibuka dari avatar lewat `getChildFragmentManager()` milik dashboard. Karena itu, sheet bisa memakai `requireParentFragment()` untuk bernavigasi lewat dashboard di belakangnya.
- Item ditampilkan sesuai peran user (bagian 6.6): "Beralih mode" hanya muncul kalau punya peran creator **dan** provider. "Jadi penyedia template" hanya muncul kalau belum punya peran provider.
- Setiap baris berupa satu `TextView` dengan ikon `app:drawableStartCompat` (lebih ringan daripada ImageView + TextView di dalam LinearLayout).

### Keluar (bagian 6.7)

`AuthRepository.logout()` memanggil `POST /auth/logout` untuk mencabut refresh token, lalu **selalu** menghapus token dan salinan user di HP, walaupun request gagal karena offline. Setelah itu app kembali ke Dashboard Pembuat Website sebagai tamu, dengan pesan "Kamu sudah keluar."

### Sesi berakhir

Kalau refresh token ditolak, `TokenAuthenticator` menghapus sesi lalu mengirim event. `MainActivity` menangkap event itu, pindah ke Dashboard Pembuat Website sebagai tamu, dan menampilkan "Sesi berakhir. Silakan masuk lagi."

### Metode login terhubung

- `SettingsViewModel` memuat `GET /users/me/identities`, dan `StateView` menampilkan keadaan memuat atau error + "Coba lagi".
- Satu baris per metode (Google, GitHub, email):
  - **Tersambung** → tombol **Lepaskan**. Tombol ini nonaktif kalau tinggal satu metode, karena backend juga menolaknya dengan `LAST_IDENTITY`.
  - **Google/GitHub belum tersambung** → tombol **Sambungkan**. Google lewat Credential Manager, GitHub lewat Custom Tab dengan hasil deep link `?result=linked`.
  - **Email belum ada** → tanpa tombol, karena belum ada endpoint untuk membuat password pada akun Google/GitHub.
- Melepas metode meminta konfirmasi dulu lewat dialog.

---

## 21. Backend Dashboard Provider

Rancangan lengkapnya ada di [`rancangan/alur-provider.md`](rancangan/alur-provider.md). Versi ini belum punya Upload, sehingga semua bagian yang menampilkan data dibangun sebagai **mesin siap pakai**. Datanya baru berasal dari test dan seeder demo, tapi langsung berfungsi begitu Upload tersedia.

### Siapa boleh memanggil `/providers/me/**`

`ProviderAccess.requireActive(userId)` dipanggil di awal setiap service provider:
- tidak punya profil provider → `403 PROVIDER_REQUIRED`
- status `suspended` → `403 PROVIDER_SUSPENDED` ("Mode provider dinonaktifkan. Hubungi admin…")

### Kenapa SQL biasa (`ProviderTemplateQueries`)

Statistik berisi hitungan dan pengelompokan (`COUNT … FILTER`, `GROUP BY`, `generate_series`). Bentuk seperti ini lebih jelas ditulis sebagai SQL lewat `JdbcClient` daripada lewat Entity JPA. Bagian SQL yang disambung (kondisi filter, urutan) hanya diambil dari daftar tetap di enum. Nilai dari user (kategori, kata kunci, halaman) selalu dikirim sebagai **parameter**, sehingga aman dari SQL injection. Tanda `%` dan `_` di kata kunci juga di-escape, supaya dicari sebagai huruf biasa.

### Angka Beranda

| Angka | Cara dihitung |
|---|---|
| **Aktif** | Jumlah template berstatus `published` (tidak terpengaruh periode) |
| **Dilihat** / **Didownload** | Jumlah `template_events` jenis `view`/`download` milik template provider sejak awal periode |
| **Periode** | `StatsPeriod`: 7 atau 30 hari terakhir **termasuk hari ini**, dihitung di zona waktu app (`app.timezone`, bawaan `Asia/Jakarta`) |

**Grafik tren:** `generate_series` membuat satu baris untuk **setiap tanggal** dalam periode, lalu digabung (LEFT JOIN) dengan hitungan download per tanggal. Tanggal tanpa download tetap muncul dengan nilai 0. Tanggal setiap event dihitung dengan `occurred_at AT TIME ZONE 'Asia/Jakarta'`, jadi download pukul 00.30 WIB masuk ke tanggal WIB yang benar, bukan tanggal UTC kemarin.

**Template populer:** hanya yang `published` dan punya download di periode itu. Urutannya berdasarkan download, lalu jumlah dilihat, maksimal 3.

**Perlu tindakan:** daftar ini dihitung dari **kondisi saat ini**, bukan disimpan. Isinya template `check_failed` (dengan jumlah error dari pengecekan terakhir), template tayang yang masih punya peringatan, draft, dan profil yang belum lengkap (bio atau keahlian kosong). Karena itu kartu otomatis hilang begitu masalahnya beres.

### Event dilihat/didownload (`TemplateEventService`)

- Boleh dipanggil **tanpa login**, karena tamu dihitung lewat `installId` (ID acak per instalasi app).
- Diabaikan (tetap dibalas `202`): template yang tidak tayang, dan event dari pemilik template sendiri.
- Download untuk `projectId` yang sama hanya tersimpan sekali. Ini dijaga oleh **index unik** di database dan `INSERT … ON CONFLICT DO NOTHING`, jadi tidak bisa terhitung ganda walaupun app mengirim ulang.
- `occurredAt` adalah waktu di HP, karena export bisa terjadi offline lalu dikirim belakangan. Waktu yang lebih dari 1 hari di masa depan ditolak.

### Template Anda

- Filter status: `all`, `published`, `needs_fix` (= tidak lolos + tayang dengan peringatan), `checking`, `draft`, `disabled`. Respons juga membawa **jumlah per status** untuk chip, misalnya "Tayang (4)". Filter kategori dan pencarian ikut diterapkan pada jumlah itu, tapi filter status tidak, supaya semua chip tetap terisi.
- Urutan: `updated` (bawaan), `downloads`, `views`, `name`. Paginasi 20 per halaman.
- Template milik provider lain dibalas `404` (bukan `403`), supaya keberadaannya tidak bocor.

### Seeder demo (`DemoTemplateSeeder`)

Hanya aktif kalau dua syarat terpenuhi: profile `dev` **dan** `app.seed.demo-templates=true` (`@ConditionalOnProperty`). `@Order(2)` memastikan seeder ini berjalan setelah `DummyDataSeeder`, yang membutuhkan tabel users masih kosong. Data demo dihapus dengan `DELETE /api/dev/demo-templates`: akun demo dihapus, dan semua datanya ikut terhapus lewat `ON DELETE CASCADE`.

**Galeri demo (`DemoGallerySeeder`, `@Order(6)`).** Syaratnya sama, ditambah akun demo sudah ada. Seeder ini memasukkan 26 template tayang dari `resources/seed/gallery/gallery.json` (baris `templates`, `template_checks`, `template_check_issues`) lewat `jsonb_populate_record`, lalu menyalin `source.zip`, `package.zip`, dan thumbnail tiap template ke folder upload. Id template sengaja tetap sama dengan aslinya, karena `manifest.json` di dalam `package.zip` menyimpan id itu. `ON CONFLICT (id) DO NOTHING` membuat seeder aman dijalankan setiap start. Batasnya: kolom `NOT NULL` baru tanpa nilai di `gallery.json` membuat insert gagal, jadi setelah migrasi seperti itu ekspor ulang `gallery.json` (perintahnya di README folder tersebut). Test: `DemoGallerySeederTest`.

Pelajaran dari test: template disimpan lewat JPA, sedangkan event ditulis lewat SQL langsung. Hibernate menunda penulisan ke database sampai akhir transaksi, jadi harus dipanggil `templateRepository.flush()` lebih dulu. Tanpa itu, foreign key `template_id` belum dikenali database.

### Yang sengaja belum dibuat

Upload, mode tandai, pengecekan otomatis sungguhan, push notification (FCM), dan pengingat berkala. Semuanya menunggu diskusi segmen Upload (bagian 9 rancangan).

---

## 22. Dashboard Provider di Android

Semua file ada di `android/app/src/main/java/com/aris/templateapp/ui/provider/`, kecuali grafik (`ui/common/AreaChartView.java`). Datanya diambil lewat `ProviderApi` → `ProviderRepository` (bab 21 untuk sisi backend).

### Peta layar

```
ProviderDashboardFragment  (shell: app bar + ViewPager2 + bottom navigation, ada di nav_graph)
 ├─ ProviderHomeFragment       tab Beranda          ┐
 ├─ ProviderUploadFragment     tab Upload (segera)  │ Fragment ANAK = halaman ViewPager2 (ProviderTabsAdapter),
 ├─ ProviderTemplatesFragment  tab Template Anda    │ bisa digeser ke samping atau dipilih lewat bottom navigation
 ├─ EarningsFragment           tab Pendapatan       │
 └─ ProviderProfileFragment    tab Profil           ┘

Dibuka DI ATAS shell lewat ProviderNav (tujuan di nav_graph, tombol kembali → tab yang sama):
 templateDetailFragment · guideFragment · providerProfileEditFragment · settingsFragment · linkedMethodsFragment
```

**Tab bisa digeser ke samping (permintaan Aris, di luar rancangan).** Tab adalah halaman **ViewPager2** (`ProviderTabsAdapter`, sebuah `FragmentStateAdapter`). `OnPageChangeCallback` menyalakan tab yang sesuai di bottom navigation, dan memilih tab di bottom navigation memanggil `setCurrentItem`. `offscreenPageLimit` (diatur `DashboardPager`) membuat semua tab tetap hidup, jadi isi dan posisi scroll tiap tab tetap utuh. Karena semua tab hidup bersamaan, "tab ini baru dibuka" ditandai oleh **`onResume`**: ViewPager2 hanya membuat halaman yang tampil berstatus RESUMED, sedangkan halaman lain cukup STARTED.

**Geseran yang berebut arah:**
- Grafik memegang geseran sejak jari menempel. Geser mendatar = memilih titik (bukan pindah tab); begitu geseran ternyata tegak, grafik melepasnya ke ScrollView.
- Baris chip filter memakai `PagerAwareHorizontalScrollView`: chip digulir dulu, dan begitu mentok di ujung, geseran dilepas ke ViewPager2 sehingga tab berpindah. `HorizontalScrollView` biasa selalu mengunci geseran walau sudah mentok.

**Kenapa bukan NavHost kedua?** Layar lanjutan tetap memakai Navigation **utama**: `NavHostFragment.findNavController(fragmentAnak)` mencari ke atas sampai NavHostFragment terdekat, yaitu milik Activity. Kalau ada NavHost kedua di dalam shell, tab Profil akan menemukan NavHost yang salah saat membuka Pengaturan.

**Tombol kembali** di tab selain Beranda membuka Beranda dulu (`OnBackPressedCallback` yang hanya aktif saat tab ≠ Beranda); di Beranda baru menutup app. **Keyboard terbuka** (mis. saat mencari) → bottom navigation disembunyikan; keadaan keyboard dibaca dari `ViewCompat.getRootWindowInsets(...).isVisible(Type.ime())` setiap layout berubah.

**Tab terpilih diingat** oleh ViewPager2 sendiri. Saat membuka detail, view shell dihancurkan, dan status ViewPager2 (halaman aktif + status tiap tab) disimpan. Saat kembali, status itu dipulihkan, sehingga tab, filter, dan posisi scroll sama seperti sebelumnya.

### Siapa memiliki data (ViewModel)

| ViewModel | Diambil dari | Alasan |
|---|---|---|
| `ProviderDashboardViewModel` | shell (`requireParentFragment()` di tab Beranda) | Shell butuh jumlah "Perlu tindakan" untuk **badge** tab Beranda; satu request dipakai bersama |
| `ProviderTemplatesViewModel` | **Activity** (`requireActivity()`) | "Filter terakhir diingat selama app terbuka" (rancangan 6.3), walau user keluar-masuk Dashboard Provider |
| `ProviderProfileViewModel` + `ProfileViewModel` | tab Profil | `ProfileViewModel` dipakai ulang untuk beralih mode & keluar |
| `TemplateDetailViewModel`, `ProviderProfileEditViewModel` | layarnya sendiri | |

**Memuat ulang diam-diam:** saat kembali ke tab (dari detail, edit profil, atau latar belakang), data diambil lagi tanpa layar loading penuh. Kalau gagal, data lama tetap tampil dan muncul snackbar. **Nomor request** (`generation`) dipakai supaya jawaban request lama, misalnya periode 7 hari yang datang setelah user memilih 30 hari, tidak menimpa data yang lebih baru.

**Mode provider ditangguhkan** saat app terbuka: `/providers/me/dashboard` membalas `PROVIDER_SUSPENDED`. ViewModel lalu memperbarui salinan user (`fetchMe`), dan shell membuka Dashboard Pembuat Website dengan banner "Mode provider dinonaktifkan…" (rancangan 3.2).

### Beranda

| Kondisi | Yang tampil |
|---|---|
| Belum punya template (`hasTemplates = false`) | Checklist provider baru: lengkapi profil → baca panduan → upload ("Segera hadir"), dengan progres "n dari 3" |
| Sudah punya template | Ringkasan (chip 7/30 hari), grafik tren, 3 template populer |
| Selalu | Perlu tindakan (disembunyikan jika kosong), Panduan, tombol Upload |

Baris di dalam kartu (Perlu tindakan, checklist, panduan) memakai satu layout serbaguna, `item_row.xml`, yang ditambahkan dari kode. Daftarnya pendek dan tetap, jadi tidak perlu RecyclerView.

Penanda "baru" pada panduan disimpan oleh `GuideStore` (SharedPreferences, per HP). Langkah "Baca panduan" di checklist selesai kalau salah satu panduan **yang sudah berisi** pernah dibuka.

### Grafik custom (`AreaChartView`)

Grafik ini digambar sendiri di `onDraw(Canvas)` (keputusan Aris: tanpa library):
1. **Skala Y** dihitung `niceMax()`: nilai terbesar dibulatkan ke atas menjadi 1/2/5 × 10ⁿ × 4. Hasilnya, 4 garis grid selalu berlabel bilangan bulat, misalnya 23 → sumbu 0–40.
2. **Garis** dibuat dengan `Path.lineTo` antar-titik. **Area** memakai path yang sama, ditutup ke dasar grafik, lalu diisi `LinearGradient` warna foreground dari alpha 70 ke 0.
3. **Label** memakai huruf kecil Plus Jakarta Sans. Untuk 7 hari ditampilkan nama hari; untuk 30 hari tanggal setiap 5 hari, ditambah hari terakhir (`DownloadTrendChart`).
4. **Ketuk/geser**: `onTouchEvent` mencari titik terdekat dari posisi jari, lalu menggambar garis vertikal + tooltip "Rab, 30 Sep · 5 download". Hanya geseran yang lebih **mendatar** (melewati *touch slop*) yang memanggil `requestDisallowInterceptTouchEvent(true)`; geseran tegak tetap dibiarkan untuk ScrollView, jadi layar bisa di-scroll walau jari mulai di atas grafik.
5. Semua warna diambil dari `@color/...`, jadi grafik otomatis ikut mode gelap.

`DownloadTrendChart` (data → titik) dan `niceMax` adalah fungsi murni, sehingga diuji dengan unit test biasa.

### Template Anda

- **Pencarian** menunggu 400 ms setelah user berhenti mengetik (`Handler.postDelayed`), supaya tidak mengirim request untuk setiap huruf. Tombol cari di keyboard langsung menjalankannya.
- **Chip status** menampilkan jumlah dari respons (`counts`). Dropdown kategori dan urutan memakai `PopupMenu`.
- **Paginasi**: `RecyclerView.OnScrollListener` memanggil `loadMore()` saat tersisa 5 kartu di bawah layar. `ConcatAdapter` menggabungkan `TemplateAdapter` (kartu) dengan `LoadingFooterAdapter` (indikator di bawah). `ListAdapter` + `DiffUtil` hanya menggambar kartu yang baru.
- **Keadaan**: kerangka (skeleton) saat halaman pertama dimuat; "Belum ada template…" + Buka panduan; "Tidak ada template dengan filter ini." + Hapus filter; error + Coba lagi. `StateView` sekarang bisa menampilkan satu tombol aksi selain "Coba lagi", dan memasang ulang warna Lottie setiap kali animasinya diganti (pengaturan warna Lottie melekat pada animasi yang sedang dimuat).
- Jumlah di chip ikut tersaring kategori & pencarian, jadi "Belum ada template" hanya ditampilkan jika jumlah Semua = 0 **dan** tidak ada filter aktif.
- `TemplateListState` adalah objek **tidak berubah** yang dibuat baru setiap kali ada perubahan, jadi layar cukup menggambar ulang dari satu objek.

### Detail, Profil, Edit profil

- Detail menampilkan status + waktu pengecekan ("Tidak lolos · 2 error · 4 Okt 11.40"), angka total, lalu daftar error (merah) dan peringatan (oranye) beserta file, baris, dan saran. Tombol aksi menunggu fitur Upload.
- Edit profil memakai **layout yang sama** dengan form provider onboarding (`fragment_provider_form.xml`). Judul dan tombol diganti, checkbox aturan disembunyikan, dan validasinya memakai `OnboardingFormValidator`. Keahlian yang tidak ada di daftar chip ditambahkan sebagai chip baru supaya tidak hilang saat disimpan.

### Teks & angka

`TemplateUi` mengubah nilai backend menjadi teks: status (`check_failed` → "Tidak lolos"), kategori, "Diperbarui 2 hari lalu" (`RelativeTime`, diuji), angka dengan pemisah ribuan Indonesia (1.234), dan tanggal "4 Okt 11.40" menurut zona waktu HP.

---

## 23. Backend galeri Template & profil pembuat website

Rancangan: [`rancangan/alur-pembuatan-website.md`](rancangan/alur-pembuatan-website.md). Bagian backend-nya kecil, karena project disimpan di HP (Room) dan bukan di server.

### Galeri (`gallery/`)

`GET /api/templates` adalah endpoint **publik**: tamu juga boleh melihat galeri. Di `SecurityConfig` yang dibuka hanya `GET /api/templates` persis, jadi `GET /api/templates/{id}/checks/latest` tetap butuh login.

| Aturan | Cara |
|---|---|
| Template yang tampil | `t.status = 'published'` **dan** `provider_profiles.status = 'active'`. Provider yang ditangguhkan adalah rem darurat untuk konten berbahaya, jadi templatenya ikut disembunyikan dari galeri |
| Urutan `popular` (bawaan) | jumlah download terbanyak → tanggal tayang terbaru → id |
| Urutan `newest` | `published_at` terbaru → id |
| Paginasi | `page` mulai 0, `size` bawaan 20, maksimal 50 (agar satu request tidak bisa meminta seluruh tabel) |
| "Template untuk anda" | Tidak punya endpoint khusus: Android memanggil `?category={tujuan website}&sort=popular&size=6` |

Kenapa tabel `templates` yang sama dengan sisi provider? Satu template cukup disimpan sekali. Provider melihatnya di "Template Anda", pembuat website melihatnya di galeri. Saat Upload sudah ada, galeri langsung terisi tanpa perubahan apa pun.

**"Dilihat" saat template diklik** (keputusan Aris): app memanggil `POST /api/templates/{id}/events` dengan `type=view` setiap kali template diklik. Endpoint ini sudah ada sejak Fase 11, jadi backend tidak perlu diubah.

### Edit profil pembuat website

`PATCH /api/users/me` (sejak W1; dulu `PATCH /api/users/me/creator-profile`) dipakai tab Profil untuk mengubah nama tampilan. Tujuan website dan nama organisasi sudah dihapus (R1), karena data organisasi kini ada di Profil organisasi. Bedanya dengan `POST /onboarding/creator`: endpoint ini **tidak** mengubah `onboardingCompleted` maupun `activeMode`.

---

## 24. Dashboard Pembuat Website di Android

File utamanya ada di `ui/creator/`, `ui/editor/`, `data/local/` (Room), dan `data/repository/ProjectRepository` + `GalleryRepository`.

### Peta layar

```
CreatorDashboardFragment  (shell: app bar + ViewPager2 + bottom nav + tombol +)
 ├─ CreatorHomeFragment      Beranda   ┐
 ├─ ProjectsFragment         Project   │ halaman ViewPager2 (CreatorTabsAdapter), bisa digeser ke samping
 ├─ GalleryFragment          Template  │
 └─ CreatorProfileFragment   Profil    ┘
Tombol + / kartu "Mulai" ─► CreateProjectSheet ─┬─ Pakai template ─► tab Template
                                                 └─ Custom ─────────► customEditorFragment (project baru)
Klik template ──► catat "Dilihat" ──► templateEditorFragment
Klik project ───► EditorNav.openProject: mode template → templateEditorFragment, custom → customEditorFragment
Profil ─► creatorProfileEditFragment · settingsFragment · providerFormFragment · beralih mode · keluar
```

**Tombol + bukan tab.** Menu bottom navigation berisi 5 item, dan item tengahnya hanya slot kosong yang dinonaktifkan. Di atas slot itu ada `MaterialButton` (kotak foreground, radius 8dp) yang sedikit dinaikkan dengan `translationY`. `FrameLayout` pembungkusnya memakai `clipChildren="false"` supaya bagian tombol yang menonjol tidak terpotong.

**Avatar → tab Profil** di kedua dashboard (keputusan Aris). `ProfileSheet` (bottom sheet menu profil) dihapus. Aksi beralih mode dan keluar tetap memakai `ProfileViewModel`.

### Project disimpan di HP: Room

Room adalah library resmi Android untuk SQLite. Ada tiga bagian:

| Bagian | File | Isi |
|---|---|---|
| Entity | `ProjectEntity` | Satu class = satu tabel. Field publik menjadi kolom; enum disimpan sebagai teks lewat `Converters` |
| DAO | `ProjectDao` | Interface berisi query SQL. Room membuat implementasinya saat compile (annotation processor) |
| Database | `AppDatabase` | Daftar entity + versi. `DatabaseModule` (Hilt) membuat satu objek untuk seluruh app |

Query yang mengembalikan `LiveData` **dipantau otomatis**: setiap kali tabel `projects` berubah (ganti nama, duplikat, hapus), Room menjalankan ulang query-nya dan layar langsung menerima daftar baru. Karena itu `ProjectRepository.rename/duplicate/delete` tidak perlu memberi tahu layar.

Filter tab Project memakai `Transformations.switchMap(filter, repository::observe)`: saat filter berubah, query lama dilepas dan query baru dipantau. Pencarian di-escape (`ProjectRepository.likePattern`) agar `%` dan `_` dari user dicari sebagai huruf biasa.

Riwayat struktur database ditulis Room ke `android/app/schemas/` (di-commit). File itu dipakai saat menulis migrasi kalau tabel berubah nanti.

**Aturan yang dipilih (tidak disebut rancangan):**
- **Ganti nama tidak mengubah `updated_at`.** "Diedit … lalu" dan "Ada perubahan sejak export terakhir" menyangkut isi website, sedangkan nama project tidak ikut ke ZIP.
- **Duplikat** mendapat id dan waktu baru, belum pernah diexport. Salinan project yang sudah diexport berstatus "Siap export".
- **Hapus project contoh** hanya menghapus baris dengan `is_sample = 1`, sehingga project buatan user aman.

### Galeri & "Template untuk anda"

- `GalleryViewModel` dimiliki **Activity**, sehingga "Lihat semua" di Beranda bisa memilih kategori lebih dulu lalu pindah ke tab Template. Polanya sama dengan Template Anda di Dashboard Provider: pencarian ditunda 400 ms, paginasi 20, skeleton, kosong, filter kosong, dan error.
- `CreatorHomeViewModel.loadRecommendations()`: tujuan website user → `?category=…&size=6`. Kalau hasilnya kurang dari 6, app memanggil sekali lagi tanpa kategori lalu menggabungkannya tanpa duplikat (`Recommendations`, diuji). Kalau gagal atau kosong, bagian ini disembunyikan.
- **"Dilihat"**: `TemplateOpener` memanggil `GalleryRepository.recordView` di latar belakang, lalu membuka editor. Kegagalannya diabaikan (tanpa antrean offline di versi awal). Event dari pemilik template sendiri memang diabaikan backend, jadi uji angka ini dengan akun lain atau sebagai tamu. `installId` dibuat sekali per instalasi (`SessionStore.getInstallId()`).

### Editor "Segera hadir"

`ComingSoonEditorFragment` berisi layout dan perilaku bersama. Dua turunannya, `TemplateEditor` dan `CustomEditor`, hanya mengisi teks dan animasi. Keduanya terdaftar sebagai tujuan terpisah di `nav_graph`, sehingga saat editor sungguhan dibuat nanti, cukup isi layarnya tanpa mengubah navigasi. Membuka editor tidak membuat atau mengubah project.

### Menu DEBUG tanpa ikut ke rilis

`SettingsFragment` meminta `Optional<DebugMenu>`. Di kode utama, `DebugMenuModule` hanya menyatakan "boleh tidak ada" (`@BindsOptionalOf`). Isinya (`SampleProjectsDebugMenu`, `DebugBindings`, `SampleProjects`) ada di **`src/debug/`**, yang hanya ikut dikompilasi di build debug. Di build rilis `Optional` itu kosong, sehingga grup DEBUG tidak pernah muncul.

### Pilihan tema di dalam app (permintaan Aris)

*Pengaturan → Tampilan → Tema*: **Ikuti sistem** (bawaan), **Terang**, atau **Gelap**. `ThemeStore` menyimpan pilihan di SharedPreferences dan memanggil `AppCompatDelegate.setDefaultNightMode(...)`. Fungsi itu menentukan apakah warna di `values-night/` dipakai, terlepas dari mode HP, lalu membuat ulang Activity yang terbuka dengan warna baru. `TemplateApp.onCreate()` memasang pilihan yang tersimpan sebelum layar pertama digambar, supaya tidak berkedip saat app dibuka. Tidak ada warna atau layout yang perlu diubah, karena semua warna sudah lewat token `@color/...` (bab 14).

### Test di HP (androidTest)

Unit test biasa berjalan di JVM laptop, yang tidak punya SQLite versi Android. Karena itu query Room diuji di **HP**: `ProjectDaoTest` memakai database di memori (`Room.inMemoryDatabaseBuilder`) dan `InstantTaskExecutorRule`, lalu memeriksa urutan, filter, pencarian `%`, jumlah per status, ganti nama, hapus, dan project contoh. Cara menjalankannya ada di README ("Test & pemeriksaan Android").

### Catatan teknis: kata "musl" di path

Saat compile, Room menguji query ke SQLite sungguhan memakai library `sqlite-jdbc`. Library itu menebak jenis Linux dengan mencari kata "musl" di path file yang sedang dibuka, dan path `/home/m-ariza-fi-i-muslimin` ikut cocok. Akibatnya ia memuat library untuk Alpine Linux dan gagal. Solusinya ada di README (Troubleshooting): jar "shim" di luar repo, yang ditambahkan ke annotation processor hanya jika `rakit.sqliteShimJar` ada di `~/.gradle/gradle.properties`.

---

## 25. Backend Upload dan mesin pengecekan

Rancangan lengkap: [`rancangan/alur-fitur-upload.md`](rancangan/alur-fitur-upload.md). Bab ini menjelaskan langkah 1 (Pilih file) dan langkah 2 (Pengecekan file) di sisi server.

### Alur besar

```
App                                   Server
───                                   ──────
POST /uploads/sessions {nama, ukuran} → upload_sessions (receivedSize = 0) + file kosong uploads/sessions/<id>.part
PUT  /uploads/sessions/<id>?offset=0  → tulis potongan 1 MB, receivedSize maju
PUT  ...?offset=1048576               → ...
POST /uploads/sessions/<id>/complete  → template (status checking) + template_checks (stage uploaded)
                                         ZIP dipindah ke uploads/templates/<templateId>/source.zip
                                         event UploadCompletedEvent → thread "cek-template-1"
GET  /uploads/<templateId>/check      ← stage: opening_zip → structure → html_library → size → done
                                         status: draft (lolos) atau check_failed (ada Error)
```

### Upload per potongan (bisa dilanjutkan)

- Setiap potongan dikirim dengan `offset` = jumlah byte yang **sudah** diterima server. Jika berbeda, server membalas `409 UPLOAD_OFFSET_MISMATCH`; app lalu memanggil `GET /uploads/sessions/<id>` dan melanjutkan dari `receivedSize`.
- Baris sesi dikunci (`SELECT ... FOR UPDATE`) selama potongan ditulis, agar dua request yang sama tidak menulis bersamaan.
- Jika koneksi putus **di tengah** potongan, `receivedSize` di database belum maju. App cukup mengirim ulang potongan yang sama; isinya menimpa.
- Sesi yang tidak selesai dalam 24 jam dihapus oleh `UploadMaintenance` tiap malam.

### Mesin pengecekan (`upload/check/`)

`TemplateChecker` adalah class Java biasa (tanpa Spring), sehingga bisa diuji cepat. Urutannya:

| Tahap | Class | Isi |
|---|---|---|
| Membuka ZIP | `ZipArchive`, `ZipReader` | Baca daftar isi ZIP sendiri: dikunci password, symlink, path `../` (zip slip), jumlah file, ukuran hasil ekstrak (zip bomb), folder pembungkus. Error **fatal** menghentikan pengecekan di sini |
| Struktur | `StructureRules` | Kode sumber yang belum di-build, file konfigurasi yang diabaikan, jenis file, jumlah halaman, nama file |
| HTML & library | `HtmlRules`, `ExternalRules`, `ReferenceRules`, `CssRules`, `ScriptRules` | Bagian 5.6 C, C2, D, E, F |
| Ukuran | `SizeRules` | Gambar > 1 MB, berat halaman > 5 MB |

Semua aturan ada di enum `CheckRule` (kode, Error/Peringatan, versi, judul). Masalah dikumpulkan di `Findings`: semua aturan tetap dijalankan dan dilaporkan sekaligus, maksimal 10 lokasi per aturan (sisanya diringkas "Dan N lokasi lain").

Beberapa cara kerja yang perlu diketahui:

- **Path**: `Ref.of(fileAsal, url)` mengelompokkan rujukan (lokal, luar, data:, mailto:, #anchor) dan menyelesaikan `./`, `../`, `%20`. URL di CSS dihitung dari folder file CSS-nya, bukan dari halaman HTML. Jika file hanya beda huruf besar/kecil, `CASE_MISMATCH` (Error) dicatat.
- **Komentar dibuang dulu** (`JsScanner`) sebelum pola berbahaya dicari, agar `// fetch('https://...')` di komentar tidak dihitung. Posisi baris tetap sama.
- **Library terkenal** di ZIP dikenali dari hash SHA-256 (`app.upload.known-libraries`) dan tidak dipindai ulang.
- **Library dari CDN**: host harus ada di `trusted-cdn-hosts`, nama paket di `allowed-libraries`, dan versinya tiga angka lengkap (`@3.14.1`).
- **Redirect JS** hanya ditolak jika berjalan otomatis (tingkat paling luar, `DOMContentLoaded`/`load`/`setTimeout`, atau IIFE). `location.href` di dalam handler klik (tombol WhatsApp) boleh.
- **File sumber `.scss/.less`** (keputusan Aris): jika dimuat HTML atau tidak ada CSS hasil build → Error `UNBUILT_RESOURCE`; jika hanya ikut terbawa di samping CSS hasil build → Peringatan `SOURCE_FILES_INCLUDED`, supaya provider tahu ada file sumber yang ikut terupload.
- **Info teknis** (`TechInfo`, kolom jsonb `templates.tech_info`): daftar halaman, library, ukuran, responsif, variabel CSS `:root` (bahan tema global di editor tandai).

### Pengecekan di latar belakang (`TemplateCheckRunner`)

`@TransactionalEventListener` menunggu transaksi `complete` tersimpan, lalu `@Async` menjalankannya di thread pool `cek-template-` (maks 2 sekaligus, karena isi ZIP dibaca ke memori). Setiap pindah tahap ditulis dengan transaksi pendek sendiri, sehingga app yang memantau melihat tahap berjalan. Hasil akhir:

| Hasil | Template | Langkah wizard | Notifikasi |
|---|---|---|---|
| Tanpa Error | `draft` | 3 (Info template) | `UPLOAD_CHECK_PASSED`; notifikasi gagal sebelumnya ditandai beres |
| Ada Error | `check_failed` | tetap 2 | `TEMPLATE_CHECK_FAILED` (muncul di "Perlu tindakan") |
| Bug server | `check_failed` | tetap 2 | Error `CHECK_INTERNAL_ERROR`: "bukan karena file-mu" |

### Draft dan kuota

- Kuota 5 = draft + upload yang sedang dicek. Penuh → `409 DRAFT_LIMIT_REACHED`.
- "Upload file perbaikan" (`templateId` diisi) menggantikan ZIP di template yang sama; versi pengecekan naik.
- Tiap malam pukul 03.00 (`app.timezone`): draft yang tidak disentuh 25 hari mendapat notifikasi `DRAFT_EXPIRING` (sekali), yang tidak disentuh 30 hari dihapus + `DRAFT_DELETED`. `Template.touch()` mengulang hitungan setiap kali draft diubah.

### Laporan keliru & Panduan

- `POST /uploads/issues/<id>/report` hanya untuk Error, satu kali per Error. Laporan disimpan di `check_reports` lengkap dengan kode & versi aturan, lokasi, dan potongan kode. Template **tidak** otomatis lolos.
- `GET /api/help/articles/<KODE>` (publik) mengembalikan artikel Panduan dari tabel `help_articles`. Aturan tanpa artikel → `404`, app membuka Panduan umum.

### ZIP uji per aturan

`backend/tools/buat-zip-uji.py` membuat `test-fixtures/<KODE>/gagal.zip` dan `lolos.zip` untuk setiap aturan, plus `_DASAR/bersih.zip` (template tanpa masalah sama sekali). `CheckRuleFixturesTest` memastikan setiap aturan punya pasangan ZIP, `gagal.zip` tertangkap, dan `lolos.zip` tidak. Batas ukuran di test diperkecil ±100× agar ZIP uji tetap kecil.

### Uji dengan template sungguhan

Saat dikembangkan, mesin ini dicoba pada template gratis populer (StartBootstrap, HTML5 UP, Tailwind Toolbox). Hasilnya sesuai aturan: Font Awesome Kit (`use.fontawesome.com`) dan script form StartBootstrap ditolak karena bukan CDN terpercaya; `noscript.css` HTML5 UP benar-benar meng-import file yang tidak ada; template Tailwind Toolbox lolos dengan 2 Peringatan.

---

## 26. Upload di Android (langkah 1–3)

Bab ini melanjutkan bab 25 di sisi app. Semua layar wizard adalah layar penuh di atas Dashboard Provider (`UploadNav`), sehingga bottom navigation tersembunyi.

### Alur layar

```
Tab Upload (ProviderUploadFragment)
  Kondisi A: kotak "Pilih file ZIP" + Sebelum upload + Alur upload
  Kondisi B: Perlu diperbaiki → Sedang dicek → Lanjutkan draft (n dari 5) → Upload template baru
        │ ZipPicker (pemilih file sistem)
        ▼
UploadCheckFragment (langkah 2)
  cek kilat di HP → [data seluler & > 10 MB? tanya] → upload per potongan → tahap server → tahap C di HP
        ├─ gagal  → "Belum memenuhi standar" (Pelajari, Laporkan, Upload file perbaikan, Nanti saja)
        └─ lolos  → Lanjut
        ▼
UploadInfoFragment (langkah 3) → UploadMarkFragment (langkah 4, Fase 17)
```

### Upload yang bisa dilanjutkan

`UploadRepository.upload` membaca file sepotong demi sepotong lewat `ContentResolver` (file dari pemilih berupa *content URI*, bukan path). Jika sebuah potongan gagal karena jaringan, app menunggu 2, 4, 8, 16, lalu 32 detik, menanyakan posisi terakhir ke server, lalu melanjutkan. Jika tetap gagal, layar menampilkan **Coba lagi**, yang melanjutkan sesi yang sama.

### Menampilkan template dengan aman

| Bagian | Cara |
|---|---|
| File situs | ZIP diekstrak `LocalSiteStore` ke `files/upload-sites/<templateId>/`; path `../` dan file sampah dilewati |
| Menyajikan file | `WebViewAssetLoader` + `LocalSitePathHandler` di `https://appassets.androidplatform.net/`; path diawali `/` dibaca dari folder utama |
| Internet | Hanya host dari `GET /uploads/settings` (CDN terpercaya, Google Fonts, YouTube/Maps); permintaan lain dibalas 403 |
| Pindah situs | Diblokir (`shouldOverrideUrlLoading`) |
| WebView mati karena memori | `onRenderProcessGone` melepas WebView itu saja, app tidak ikut tertutup |

### WebView tersembunyi (`OffscreenPage`)

Dipakai untuk tahap C dan thumbnail. Lebarnya ditentukan dalam piksel CSS (390 = HP, 1280 = Desktop) lalu dikali kepadatan layar; tingginya sama dengan lebar agar potretnya persegi. WebView ditaruh di belakang isi layar dan digambar dengan CPU (`LAYER_TYPE_SOFTWARE`), supaya `draw()` ke Bitmap selalu berisi tampilan halaman.

- **Tahap C** (`DeviceChecker`): setiap halaman dimuat di lebar HP; error dari console WebView menjadi `JS_RUNTIME_ERROR`, `scrollWidth > innerWidth` menjadi `HORIZONTAL_OVERFLOW`. Hasilnya dikirim ke `PUT /uploads/{id}/device-warnings` (maks 20, hanya Peringatan).
- **Thumbnail** (`ThumbnailCapture`): bagian atas index.html (Otomatis), atau section pilihan dari `assets/upload/sections.js` (deteksi berlapis: `data-section` → tag semantik → membaca tampilan → seluruh halaman). Gambar provider dipotong persegi di tengah. Semua menjadi JPEG 720 px < 1 MB.

### Info template

Isian diisi sekali dari server, lalu form menjadi sumber kebenaran. Setiap perubahan dikirim setelah jeda 800 ms, hanya field yang berubah (`PATCH /uploads/{id}/info`); jika gagal, field itu masuk antrean lagi. **Lanjut** aktif setelah nama 3–60 karakter, kategori, deskripsi 20–300 karakter, dan minimal 1 kata kunci. Nama yang sama dengan template lain milik provider memunculkan peringatan di bawah input.

### Daftar masalah yang sama di dua layar

`IssueListBinder` dipakai layar "Belum memenuhi standar" dan Detail template: judul aturan, pesan, letak, saran, tautan **Pelajari cara memperbaikinya** (artikel dari server; jika belum ada, Panduan "Syarat lolos pengecekan"), dan **Ini keliru? Laporkan** untuk setiap Error.

---

## 27. Editor Tandai bagian

Langkah 4 Upload (rancangan bagian 7). Data tandaan berbentuk JSON (bagian 11): `pages`, `sections`, `fields` (kunci, label, jenis, batas, gaya, elemen), `theme`.

### Nomor elemen (`data-tpl-id`)

Server mem-parse setiap halaman dengan jsoup lalu memberi nomor 1, 2, 3, … pada semua elemen menurut urutan dokumen (`TemplateNumbering`). HP mengunduh salinan bernomor ini (`GET /uploads/{id}/work-package`), bukan ZIP asli. Karena parse jsoup selalu sama, saat Kirim server bisa memberi nomor ulang pada HTML asli dan menemukan elemen yang sama. Elemen yang diketuk tanpa nomor pasti dibuat JavaScript, jadi ditolak dengan pesan.

### Alur ketukan

```
ketuk elemen di WebView
  → mark.js (capture, preventDefault): RakitBridge.select(24)      ← hanya angka yang menyeberang ke Java
  → Java: RakitMark.select(24) + RakitMark.describe(24)            ← Java yang meminta data
  → MarkElementSheet → MarkingEditor.saveField(...) → setMarks()   ← label ✓ digambar di lapisan terpisah
```

### Slide

`RakitMark.tops(...)` memberi posisi elemen awal setiap section. Section pertama mulai dari 0, terakhir sampai ujung dokumen, sisanya sampai section berikutnya. `RakitMark.slide(top, bottom)` meredupkan area lain dan membatasi gulir. Tinggi bingkai WebView = tinggi section × skala (lebar WebView ÷ `innerWidth`). Tampilan Desktop memakai `desktop.js` (viewport 1280 px) yang dipasang sebelum halaman dimuat.

### MarkingEditor

Class Java biasa (diuji `MarkingEditorTest`): kunci otomatis dari label (`Judul utama` → `judul_utama`, `_2` jika sudah ada), hubungkan elemen ke isian lain (elemen lama dilepas; isian kosong dihapus), gabung/hapus/pecah section (isian pindah ke section tujuan), saran "Tandai semua", tema global, dan undo/redo berbasis salinan JSON. "Belum disimpan" = data sekarang berbeda dari data yang terakhir tersimpan di server.

### Simpan, cadangan, Coba

- **Simpan** → `PUT /uploads/{id}/marking`; server mengecek label, kunci unik (`^[a-z][a-z0-9_]{0,39}$`), elemen ada di HTML asli, satu elemen hanya untuk satu isian, gaya & tema dari daftar.
- Setiap perubahan dicadangkan ke SharedPreferences (`MarkingBackupStore`); saat dibuka lagi: "Pulihkan perubahan?".
- **Coba** aktif setelah minimal 1 isian tersimpan; jika ada perubahan belum disimpan muncul "Simpan & coba".

### Bagian yang sama di beberapa halaman

`PageScanner` membuka halaman lain di WebView tersembunyi, mendeteksi section, dan menghitung sidik jarinya (`RakitMark.fingerprint`: HTML tanpa nomor → hash). Menandai elemen di section yang sidik jarinya sama di halaman lain memunculkan tawaran "Tandai sekali untuk semua halaman"; elemen dipasangkan menurut urutannya di dalam section.

---

## 28. Coba, Kirim, dan paket template

### Langkah 5: Coba sebagai pengguna

Preview memakai salinan bernomor yang sama dengan editor Tandai, ditambah `assets/upload/try.js`. Setiap perubahan di form disimpan ke `TrySession` (memori, tidak dikirim ke server), lalu `RakitTry.apply({fields, theme})` dijalankan:

| Isian | Diterapkan sebagai |
|---|---|
| Teks / paragraf / teks tombol | `textContent` elemen (ikon di dalam tombol dipertahankan) |
| Link / link tombol | atribut `href` |
| Gambar | `src` (atau `background-image`), dari gambar pilihan sebagai data URL |
| Gaya | satu `<style id="rakit-custom">` di akhir `<head>`: `[data-tpl-id="24"]{color:#1e3a8a !important}` |
| Tema | `:root{--primary:#16a34a}` di style yang sama |

Di template sungguhan pembuat website, selector-nya `[data-key="…"]` dan file-nya `custom.css` (bagian 7.11). **Uji isi panjang** mengisi teks sampai batas karakter dan gambar dengan rasio 3:1/1:3. **Ubah tandaan ini** membuka editor Tandai dengan argumen `focusKey`.

### Langkah 6: Kirim

```
POST /uploads/{id}/submit {agreedAssetRights}  → cek info lengkap, ≥ 3 isian → status checking
  PublishRunner (thread cek-template-):
    aturan file (TemplateChecker) + tandaan (MarkingValidator) dicek lagi
    PackageBuilder: salin library CDN → sisipkan atribut → package.zip
  lolos → published + notifikasi TEMPLATE_PUBLISHED        gagal → kembali ke draft + daftar masalah
```

### Paket template (`PackageBuilder`)

1. Setiap halaman diberi nomor ulang dengan `TemplateNumbering` (hasilnya sama dengan salinan di HP), lalu atribut disisipkan: `data-section` pada elemen section, `data-edit` (jenis), `data-key`, `data-label` pada elemen isian. Nomor `data-tpl-id` dibuang dari paket.
2. `<script src>` dan `<link rel="stylesheet">` dari CDN terpercaya diunduh ke `vendor/<paket>@<versi>/<path di CDN>` lalu diganti ke path relatif (halaman di subfolder mendapat `../`). File CSS library ikut membawa font/gambar yang dirujuknya.
3. Google Fonts dan link lain dibiarkan. Jika unduhan gagal, Kirim gagal dengan `LIBRARY_COPY_FAILED`.

### Galeri

Template `published` milik provider aktif muncul di `GET /api/templates`. Pencarian kini mencari di nama, deskripsi, dan kata kunci. Thumbnail tampil di galeri, Template Anda, dan detail lewat `ThumbnailLoader`.

### Data demo untuk mencoba Upload

Seeder demo (`--app.seed.demo-templates=true`) memberi ZIP situs contoh sungguhan (`seed/DemoSite.java`) ke tiga template milik `demo-provider`, agar wizard bisa dicoba tanpa membuat ZIP sendiri:

| Template | Kondisi awal |
|---|---|
| Landing Event | Tidak lolos (ZIP memakai `<base href>`), bisa diperbaiki lewat "Upload file perbaikan" |
| Organisasi Pemuda | Dicek mesin pengecekan sesaat setelah backend start, lalu menjadi draft langkah 3 |
| Instansi Desa | Draft langkah 3 (Info template) |

Data demo yang sudah ada tidak diisi ulang. Untuk memulai dari awal: `DELETE /api/dev/demo-templates` (ikut menghapus file ZIP di `backend/uploads/`), lalu restart backend.

### Urutan isian

Isian disimpan menurut posisi elemen pertamanya di situs: urutan halaman, lalu nomor `data-tpl-id` (yang mengikuti urutan HTML). Pengurutan dilakukan di HP (`MarkingEditor.sortFields`) dan di server saat Simpan (`MarkingData.inPageOrder`), sehingga form Coba dan paket akhir tersusun dari atas ke bawah seperti halamannya.

### Thumbnail dari section

`OffscreenPage.capture` menggulir ke posisi section. Halaman yang pendek tidak bisa digulir sejauh itu, jadi posisi gulir yang benar-benar tercapai (`window.scrollY`) dibandingkan dengan yang diminta, dan selisihnya digeser saat menggambar ke Bitmap.

### Tandaan bersarang

Teks, Paragraf, dan Tombol mengganti **seluruh isi** elemen, sedangkan Gambar dan Link hanya mengubah `src`/`href`. Karena itu elemen berjenis Teks/Paragraf/Tombol tidak boleh membungkus elemen bertanda lain (keputusan Aris, 8 Oktober 2026). Pengecekan ada di tiga tempat:

| Tempat | Cara |
|---|---|
| Sheet Tandai elemen | `describe` di `mark.js` mengirim `markedAncestors`/`markedDescendants`; `MarkElementSheet.nestingProblem` menampilkan peringatan dan menonaktifkan Simpan. "Hubungkan ke isian lain" ikut dicek |
| Saran "Tandai semua" | `suggest` melewati elemen yang membungkus/berada di dalam elemen bertanda |
| Server (Simpan & Kirim) | `TemplateNumbering.parents` memetakan induk tiap elemen; `MarkingValidator.validateNesting` menolak dengan pesan yang tampil di dialog app |

### Form Coba untuk template besar

Teks asli semua isian diambil dengan satu panggilan `RakitTry.originals(ids)`, lalu form dibangun sekali dan bertahap (3 isian per frame, `TryForm.addFieldsFrom`). Contoh warna memakai View ringan, bukan Chip.

### Mode fokus saat mengetik di Coba

Keadaan keyboard dibaca dari `WindowInsetsCompat` setiap kali layout berubah. Saat keyboard terbuka, kontrol selain isian disembunyikan, form dinaikkan hingga menyisakan strip preview (`try_sheet_typing_preview`), preview digulir ke elemen yang diedit, dan kolom aktif digulir tepat di atas keyboard.

### Saran menghubungkan lintas halaman

Tawaran "Bagian ini sama di N halaman" hanya muncul saat menandai. Jika provider memilih "Halaman ini saja", bar saran di halaman lain kemudian menampilkan "“…” juga ada di halaman ini tapi belum dihubungkan" (`UploadMarkFragment.offerCrossPageLink`). Kembaran elemen dicari dengan `PageScanner.sameElementElsewhere` (section dengan struktur dan isi sama).

### Tombol pilihan HP / Desktop

Toggle HP/Desktop memakai `MaterialButtonToggleGroup` dengan style `Widget.App.Button.Toggle`. Tombol terpilih diisi warna foreground (sama seperti chip terpilih), karena style bergaris biasa tidak membedakan tombol terpilih dan tidak terpilih.

---

## 29. Paket template untuk pembuat website

Rancangan: [`alur-buat-website-via-template.md`](rancangan/alur-buat-website-via-template.md). Saat provider menekan **Kirim**, server membuat `package.zip` (bab 28). Sejak Fase 19, paket itu juga berisi **`manifest.json`**: daftar isi yang dibaca HP pembuat website untuk menyusun form editor.

```
package.zip
├── manifest.json          ← dibuat ManifestBuilder
├── index.html, ...        ← HTML asli + data-edit / data-key / data-label / data-section
├── css/ js/ img/
└── vendor/                ← library CDN yang sudah disalin
```

Isi `manifest.json` (ringkas):

| Bagian | Isi |
|---|---|
| `templateId`, `version` | ID template dan versi paket (selalu 1 sampai fitur versi template dibahas) |
| `pages` | `{file, name}` untuk pemilih halaman |
| `sections` | `{id, page, name}` untuk chip section di editor |
| `theme` | `{var, label, type, default}`; `default` diambil dari `:root` CSS template |
| `fields` | `{key, label, type, hint, maxLength, required, order, sectionId, aspectRatio, pages, sample, sampleHref, styles}` |

`sample` adalah isi contoh provider (teks, URL, atau path gambar seperti `img/hero.jpg`). Editor memakainya untuk tanda "Masih teks contoh". Elemen HTML-nya ditemukan lewat `[data-key="..."]`; satu `key` bisa ada di beberapa elemen dan beberapa halaman (isian terhubung, daftar halamannya di `pages`).

### Endpoint (publik, tamu boleh)

| Method & path | Hasil |
|---|---|
| `GET /api/templates/{id}` | Detail untuk layar Unduh: nama, kreator, kategori, deskripsi, kata kunci, halaman, library, responsif, `version`, `packageSizeBytes` (null = belum punya paket) |
| `GET /api/templates/{id}/package` | File ZIP paket, dengan `Content-Length` (untuk progres) dan header `X-Template-Version` |
| `POST /api/templates/{id}/events` | Event `view` / `download` (sudah ada sejak Fase 11) |

Aturan tampilnya sama dengan galeri: hanya template `published` milik provider `active`; selain itu 404.

### Paket lama dan paket contoh

- `PackageManifestBackfill` berjalan setiap backend start: template tayang yang `package_size`-nya masih kosong dilengkapi manifest. Setelah itu tidak disentuh lagi.
- `DemoPackages` (kini **hanya di test**, `src/test/...`) membuat paket contoh dari `resources/seed/template-packages/{slug}/` (`site/` + `marking.json`). Elemen di `marking.json` ditunjuk dengan **selector CSS**, lalu diubah menjadi nomor `data-tpl-id`, kemudian diproses `PackageBuilder` + `ManifestBuilder` yang sama dengan Kirim sungguhan. Gambar contohnya dibuat `tools/buat-gambar-demo.py`.

## 30. Editor template mode di Android

Rancangan: [`alur-buat-website-via-template.md`](rancangan/alur-buat-website-via-template.md). Alur besarnya:

```
Galeri → klik template → Layar Unduh (sekali) → Editor → (Kelengkapan) → Export ZIP → Selesai + Panduan
```

### Layar Unduh (`ui/template/`)

`TemplateDownloadViewModel` mencatat "Dilihat", lalu memeriksa tabel `template_packages`. Jika paket sudah ada, editor langsung dibuka. Jika belum: detail dimuat, (dialog data seluler untuk paket > 10 MB), lalu `TemplatePackageRepository.download` menulis ZIP ke cache, `PackageExtractor` mengekstraknya ke `files/templates/{id}/.tmp-1/`, dan folder itu diganti nama menjadi `files/templates/{id}/1/`. Entri ZIP dengan path berbahaya membuat paket ditolak.

### Data di HP

| Tempat | Isi |
|---|---|
| Room `projects` | metadata project + `source_template_id`, `template_version`, `status`, `missing_count`, `last_exported_at` |
| Room `template_packages` | paket yang sudah diunduh (folder, ukuran, waktu dipakai); paket tak terpakai > 30 hari dihapus saat app dibuka |
| Room `pending_events` | event "view"/"download" yang belum terkirim; dikirim `SendEventsWorker` (WorkManager) saat online |
| `files/projects/{id}/values.json` | nilai isian, gaya, tema (`ProjectValues`) |
| `files/projects/{id}/images/` | foto pilihan user (WebP) |

Database naik ke versi 2 lewat **AutoMigration** (hanya menambah tabel & kolom yang boleh kosong).

### Editor (`ui/editor/`)

| Class | Tugas |
|---|---|
| `TemplateEditorFragment` | Tiga zona (app bar, preview, bottom sheet), chip section ✓/·N, tab Isi/Gaya, pemilih halaman, HP/Desktop, preview layar penuh, mode fokus keyboard, Photo Picker |
| `TemplateEditorViewModel` | Nilai di memori, undo/redo (50 langkah), autosave 500 ms, project dibuat saat perubahan pertama, export |
| `EditorPreview` + `assets/editor/editor.js` | WebView aman; skrip `RakitEditor.apply/setField/css/highlight/computed`; ketukan elemen → `RakitBridge.tap(key)` |
| `EditorForm` | Form per jenis isian & kontrol gaya; dibangun 3 isian per frame |
| `CompletenessDialog`, `ExportDialog`, `ExportDoneDialog` | Layar penuh di atas editor, memakai ViewModel editor |

Perubahan di form → ViewModel → `Change(key)` → `RakitEditor.setField(...)` (tanpa memuat ulang halaman). Undo/redo/reset → `RakitEditor.apply(...)` untuk semua isian.

### Logika murni (`core/template/`, diuji di laptop)

| Class | Aturan |
|---|---|
| `CompletenessChecker` | Perlu dilengkapi: wajib kosong, wajib masih contoh, link tidak valid. Saran: opsional masih contoh. Status: draft/ready, atau exported jika pernah diexport |
| `CustomCss` | `:root{…}` + `[data-key="k"]{…!important}` (preview) / `.ws-k{…}` (export); hanya hex valid & angka dalam rentang |
| `LinkRules` | Hanya `https://`, `http://`, `mailto:`, `tel:`, `https://wa.me/…`; nomor WhatsApp → `wa.me/62…` |
| `ColorContrast` | Rasio kontras WCAG, peringatan di bawah 4,5 |
| `ImageProcessor` | EXIF, potong tengah sesuai rasio, maks 1920 px, WebP 80 |
| `ProjectExporter` | jsoup: terapkan nilai, `img/user/`, `custom.css` terakhir di `<head>`, hapus atribut `data-*` app, buang manifest & foto contoh yang diganti |
| `ExportNames` | "Dapur Mama Rina" → `dapur-mama-rina.zip` |

### Export

ZIP dibuat di `cache/exports/` (thread disk yang sama dengan autosave, jadi isi terakhir pasti tersimpan). **Simpan ke HP** menyalinnya ke lokasi pilihan user (`ACTION_CREATE_DOCUMENT`); **Bagikan** memakai `FileProvider` (`res/xml/file_paths.xml`, hanya folder `exports/`). Setelah itu project menjadi **Diexport**; export pertama project berbasis template memasukkan event `download` ke antrean.

## 31. Ruang kerja organisasi (OrgSpace)

Rancangan: [`revisi-fondasi-orgspace.md`](rancangan/revisi-fondasi-orgspace.md) bagian 3–4. Mulai revisi OrgSpace, setiap pembuat website bekerja di dalam **ruang kerja**: organisasi (banyak anggota) atau ruang pribadi (satu orang). Website nanti dimiliki ruang kerja, bukan user, sehingga tetap utuh saat pengurus berganti.

### Tabel (V17)

```
users ──< organization_members >── organizations ──< organization_invitations
  └─ last_organization_id ───────────┘     └──< activity_logs
```

| Tabel | Isi penting |
|---|---|
| `organizations` | `type` (`organization`/`personal`), nama, nama singkat (untuk sapaan `{org}`), kategori + jenjang + instansi (hanya organisasi), periode, logo, kontak & media sosial |
| `organization_members` | primary key (organisasi, user), `role` (`owner`/`admin`/`editor`), jabatan |
| `organization_invitations` | **hash** kode undangan, peran, kedaluwarsa, dicabut |
| `activity_logs` | pelaku, aksi (`member.joined`, `org.ownership_transferred`, …), metadata jsonb |

Index unik parsial `UNIQUE (created_by) WHERE type = 'personal'` menjamin satu ruang pribadi per user.

### Peran di satu tempat

`OrgAction` mendaftar setiap aksi beserta peran minimalnya (mis. `PUBLISH` → Admin, `DELETE_ORGANIZATION` → Pemilik). Setiap service memulai dengan:

```java
OrganizationAccess.Membership m = access.require(orgId, userId, OrgAction.EDIT_PROFILE);
// → ORG_NOT_FOUND / NOT_ORG_MEMBER / ROLE_NOT_ALLOWED jika gagal
```

Aturan anggota yang lebih rinci (Admin tidak boleh menyentuh Pemilik, Pemilik hanya lewat serah terima, Pemilik terakhir tidak boleh keluar) ada di method statis `canChangeRole`, `canRemove`, `canInvite`, `canLeave`, dan dites per baris di `OrganizationAccessTest`. Sebelum aturan "minimal satu Pemilik" dan "batas anggota" dicek, semua baris anggota organisasi itu **dikunci** (`lockAllByOrganizationId`).

### Kode undangan

```
Admin: POST /organizations/{id}/invitations {role} → { code: "OSIS-7K2P" }  (sekali saja)
Calon anggota: POST /invitations/preview {code} → nama, logo, peran
               POST /invitations/accept {code, positionTitle?} → masuk sebagai Editor/Admin
```

Kode dinormalkan (`osis 7k2p` = `OSIS-7K2P`) lalu di-hash SHA-256 sebelum dicari. Satu kode berlaku 7 hari, boleh dipakai beberapa orang, bisa dicabut. `AttemptLimiter` membatasi 10 percobaan per menit per user.

### Onboarding pembuat website

App memanggil `POST /organizations` (buat organisasi / ruang pribadi) atau `POST /invitations/accept` lebih dulu, baru `POST /users/me/onboarding/creator {displayName}`. Tanpa ruang kerja, endpoint terakhir menolak `ONBOARDING_NEEDS_SPACE`. Ruang kerja yang baru dibuat/dimasuki disimpan di `users.last_organization_id` (juga lewat `PATCH /users/me/last-organization`) dan dikirim di `UserResponse.lastOrganizationId`.

### Kategori & logo

- `GET /api/meta/categories` (publik) menyajikan jenjang dan kategori dari enum `OrgLevel` + `OrgCategory`; kombinasi yang salah ditolak `CATEGORY_LEVEL_MISMATCH`.
- `OrgLogoStorage` membaca isi file (PNG/JPG), memotong persegi, memperkecil maks 512 px, dan menulis ulang sebagai PNG di `ORG_LOGO_DIR`. URL-nya `/api/organizations/{id}/logo?v=<waktu>` (publik).

### Di Android: ruang kerja aktif (R3)

```
SessionStore (daftar + id aktif, tetap ada saat offline)
      ▲  simpan
WorkspaceRepository ── refresh() ← GET /organizations   (dashboard onStart)
      │                select(id) → PATCH /users/me/last-organization (best-effort)
      ▼  LiveData
WorkspaceViewModel → app bar "Nama ruang kerja ▾" → WorkspacePickerSheet
                   → needsWorkspace (user login tanpa ruang kerja) → WorkspaceChoiceFragment
```

- **Onboarding**: Pilih peran → `WorkspaceChoiceFragment` → `OrganizationFormFragment` / `JoinOrganizationFragment` / `PersonalSpaceFragment`. `WorkspaceSetupViewModel` membuat/memasuki ruang kerja dulu, lalu menyelesaikan onboarding. Jika langkah kedua gagal, Coba lagi hanya mengulang langkah itu (`retryPendingFinish`), sehingga organisasi tidak dibuat dua kali.
- **Form organisasi**: chip jenjang & kategori dari `GET /api/meta/categories` (`CategoryChips`, dipakai juga di Profil organisasi). Aturan isian ada di `OrganizationForm` (logika murni, dites di laptop).
- **Gabung**: Cek kode (`/invitations/preview`) menampilkan kartu nama + logo + peran; Gabung sekarang (`/invitations/accept`). Input kode memakai `InputFilter.AllCaps`; normalisasi tetap di backend.
- **Keluar akun / sesi berakhir** → `WorkspaceRepository.clear()` agar ruang kerja akun lama tidak terbawa.

### Di Android: kelola organisasi (R4)

Dibuka dari pemilih ruang kerja → **Kelola ruang kerja ini** (`OrganizationFragment`). Semua layar menerima argumen `organizationId` (`OrganizationArgs`) dan memanggil `OrganizationRepository`.

| Layar | Isi | Siapa |
|---|---|---|
| `OrganizationFragment` | Logo, "Peranmu", jumlah anggota, menu | Semua anggota; Serah terima & Hapus hanya Pemilik; Anggota/Serah terima/Keluar tidak ada di ruang pribadi |
| `OrganizationProfileFragment` | Identitas, jenjang/kategori, periode, kontak, media sosial, Ganti logo | Ubah: Admin & Pemilik; Editor hanya melihat |
| `MembersFragment` + `InviteSheet` | Pengurus, undangan aktif, buat kode (Salin/Bagikan), ubah peran/jabatan, keluarkan, cabut | Undang & atur: Admin ke atas; Admin tidak bisa menyentuh Pemilik |
| `TransferOwnershipFragment` | Pilih Pemilik baru + peranmu setelahnya | Pemilik |
| `ActivityFragment` | Riwayat berupa kalimat (`ActivityText`), per halaman | Semua anggota |

- Menu yang tampil mengikuti `Organization.canManage()` / `isOwner()`, tetapi keputusan akhirnya tetap di backend (`OrganizationAccess`).
- Logo diproses di HP dulu (`ImageProcessor.logoPng`: EXIF, potong persegi, 512 px, PNG), lalu backend memprosesnya lagi.
- Aksi yang mengubah nama/logo/keanggotaan memuat ulang `WorkspaceRepository`, sehingga app bar dan pemilih langsung berubah. Layar Organisasi dan Anggota memuat ulang di `onResume` (misalnya kembali dari WhatsApp setelah membagikan kode).

## 32. Dashboard pembuat website OrgSpace (W1–W4)

Rancangan: [`alur-pembuatan-website.md`](rancangan/alur-pembuatan-website.md) (revisi 12 Oktober 2026). Dashboard selalu menampilkan isi **ruang kerja aktif**.

### Kerangka (W1)

```
App bar:  [logo] Nama singkat ▾ ─────────────── (avatar → tab Profil)
             └─ WorkspacePickerSheet: daftar ruang kerja (WorkspaceRows) · Kelola organisasi/ruang pribadi
                                      · Buat organisasi baru · Gabung organisasi · Buat ruang pribadi (jika belum)
Menu bawah: Beranda · Website · [ + ] · Template · Profil
             [ + ] → CreateProjectSheet: Pakai template (tab Template) | Rakit sendiri ("Segera hadir")
```

- Tamu yang menekan **+** atau kartu Mulai dibawa ke layar Masuk (`CreatorDashboardFragment.showCreateSheet`), karena website disimpan di cloud milik ruang kerja (keputusan G1).
- **Rakit sendiri** membuka `ComingSoonEditorFragment.CustomEditor` berjudul "Website {org}" dan tidak membuat website.
- Tab Profil = akun pribadi: kepala profil + **Ubah nama tampilan** (`PATCH /api/users/me`), **Ruang kerja saya** (ketuk = pindah), menu. Pemilih dan Profil memakai `WorkspaceRows` yang sama.
- Pindah ruang kerja lewat `WorkspaceRepository.select` → semua layar yang mengamati `getActive()` ikut berubah.

### Website di cloud & tab Website (W2)

Mulai W2, website (`projects`) disimpan di **server** dan dimiliki ruang kerja. Room di HP hanya cache.

```
projects ──< project_assets        (gambar, "asset:{id}" di isi)
   │  ├── project_locks            (kunci edit, satu orang per website)
   │  └──< project_content_backups (isi yang tergeser)
   └── sites (1:1, ada jika pernah terbit) ──< site_releases (snapshot isi tiap versi)
   └──< publish_requests           ("Minta diterbitkan", maks satu yang open)
```

**Status dihitung server** di `WebsiteQueries` (satu query, LEFT JOIN `sites` + rilis aktif + kunci):

| Kondisi | Status |
|---|---|
| belum ada baris `sites` | `draft` |
| `sites.status = online` | `online` (+ `hasUnpublishedChanges` jika `content_updated_at` > waktu rilis aktif) |
| `offline` / `suspended` | Dimatikan / Ditangguhkan |

| Endpoint | Peran |
|---|---|
| `GET /api/organizations/{orgId}/websites?status=all\|draft\|online\|changed&q=&sort=updated\|newest\|name&page=&size=` → `items`, `counts`, `sitesUsed`, `sitesLimit`, `hasMore` | anggota |
| `GET /api/projects/{id}` (kartu + isi + `publishedAt` + `openRequest` + `suspensionReason`) | anggota |
| `PATCH /api/projects/{id}` `{name}` · `POST /api/projects/{id}/duplicate` | Editor ke atas |
| `DELETE /api/projects/{id}` `{confirmName?}` | Pemilik (website yang pernah terbit wajib `confirmName`); pembuat boleh menghapus draft barunya yang belum diubah |
| `POST /api/projects/{id}/publish-requests` `{note?}` | Editor ke atas |
| `GET /api/organizations/{orgId}/publish-requests` · `POST /api/publish-requests/{id}/dismiss` | Admin & Pemilik |

Duplikat menyalin baris aset dan mengganti rujukan `asset:{id}` di isi (`ContentAssets.remap`), karena isi hanya boleh merujuk aset miliknya.

**Android** (`ui/website/`):

```
WebsitesFragment ── WebsitesViewModel ── WebsiteRepository ── WebsiteApi
   (cari 400 ms,      (paginasi 20,        │  online: hasil server; daftar tanpa filter → Room "websites"
    chip, urutan)      generation)         └─ offline (IOException, halaman 0): Room + WebsiteQuery.apply/count
   └─ kartu → WebsiteManageFragment (kerangka bagian 5; Terbitkan & bagian publish "Segera hadir")
```

- `WebsiteQuery` (murni Java, dites) menerapkan filter/urutan yang sama dengan server saat offline.
- Peran dari ruang kerja aktif: Hapus hanya Pemilik; Domain & Pengaturan situs hanya Admin/Pemilik; Editor melihat **Minta diterbitkan**.
- Room naik ke versi 3 (`@AutoMigration(2 → 3)`, tabel `websites`). Tabel `projects` lama (project di HP) masih dipakai Beranda & editor sampai fase T.

### Beranda (W3)

```
CreatorHomeFragment ── CreatorHomeViewModel ── WebsiteRepository.page(org, tanpa filter, 0) → 4 website teratas + counts.changed
        │                                   └─ WebsiteRepository.openRequests(org)  (Admin/Pemilik saja)
        ├─ tamu ................ "Saatnya organisasimu punya rumah online" + Template populer + Panduan
        ├─ belum ada website ... "Kerja keras {org} layak dilihat banyak orang" + Mulai besar
        └─ sudah ada ........... "Hai, {nama}" + Lanjutkan + Mulai satu baris (+ banner Periksa / Lihat)
```

- Pilihan tamu (Pakai template / Rakit sendiri) disimpan di `PendingStart` (ViewModel milik Activity) lalu dijalankan `CreatorDashboardFragment.start()` setelah user masuk dan punya ruang kerja (G1).
- `WebsitesViewModel` dimiliki shell dashboard, sehingga `openWebsites(Filter.CHANGED)` dari banner Beranda langsung memilih chip.
- Kartu Lanjutkan sementara membuka halaman kelola website sampai editor cloud (T4) ada.
- Panduan statis ada di `Guide` (+ `strings_home.xml`); yang fiturnya belum ada tampil "Segera hadir".

### Galeri dengan kategori organisasi (W4)

- Kategori template = kategori organisasi (`OrgCategory`, V20). "Isi template" (`ContentTag`, kolom `templates.content_tags`) tampil sebagai "Punya: …".
- `GET /api/meta/categories` → `levels`, `categories` (+ jenjang yang boleh), `contentTags` (+ `core`). App menyimpan salinannya (`SessionStore`) dan membaca label lewat `CategoryLabels`.
- Galeri: chip "Semua" + `categoriesFor(jenjang ruang kerja)`; tamu/ruang pribadi semua kategori. Beranda: kategori ruang kerja dulu, dilengkapi `Recommendations.merge`.
- Upload → Info template: kategori (satu) + Isi template (minimal satu; saran ✦ dari `ContentTagSuggester`). Saat Kirim, konten Inti yang belum dicentang menghasilkan Peringatan `ORG_CORE_CONTENT`.

## 33. Portal web: landing, dokumentasi, monitoring, kritik & saran (WEB1)

Rancangan & kontrak lengkap: [`portal-web.md`](rancangan/portal-web.md). Kode web: folder [`OrgSpace-Website/`](../../OrgSpace-Website/) di repo yang sama.

### Gambaran

```
Browser ─► Next.js (OrgSpace-Website/) ─► REST API Spring Boot (backend/) ─► PostgreSQL
           ├ (site)/          landing + /docs           → GET /api/public/**   (tanpa login, di-cache)
           ├ dashboard/(panel) ringkasan, feedback, ... → GET/POST /api/admin/** (akun is_admin)
           └ proxy.ts         perbarui access token (refresh) sebelum /dashboard dirender
```

### Backend (paket baru)

| Paket | Isi |
|---|---|
| `admin/` | `AdminGuard` (interceptor `/api/admin/**`, cek `users.is_admin` dari database setiap request), `AdminController` (`/admin/me`, `/admin/users`, `/admin/system`), `AdminUserQueries` |
| `monitoring/` | `UsageTrackingFilter` (filter paling luar, mencatat pola endpoint + status + durasi + user + platform), `UsageRecorder` (hitungan di memori, ditulis berkala dengan UPSERT), `ClientPlatform` (header `X-OrgSpace-Client`), `StatsService` + `StatsMetric` + `StatsRange`, `AdminStatsController` |
| `feedback/` | `FeedbackService` (aturan status & tanda belum dibaca, batas harian), `FeedbackController` (pengirim), `AdminFeedbackController` (tim) |
| `docs/` | `DocService`, `DocCategory`, `DocsController` (publik), `AdminDocsController` |
| `portal/` | `PortalController` (`/public/overview` untuk landing) |
| `seed/PortalDemoSeeder` | dev: admin `dummy1`, feedback contoh, statistik 30 hari |

Migrasi `V21__portal_web.sql`: `feedback`, `feedback_messages`, `doc_articles` (+ 6 artikel awal), `user_daily_activity`, `api_traffic_daily`.

### Kenapa statistik dikumpulkan di memori dulu?

Menulis satu baris database untuk setiap request akan menggandakan beban database. `UsageRecorder` menjumlahkan di
`ConcurrentHashMap` (per hari + endpoint, dan per user + hari + platform), lalu tiap 60 detik menulisnya dengan
`INSERT ... ON CONFLICT DO UPDATE` (UPSERT). `compute()`/`remove()` per kunci membuat tidak ada hitungan yang hilang
di antara penambahan dan penulisan. Rute dicatat sebagai **pola** (`/api/projects/{id}`) agar ID tidak membuat
baris baru dan tidak ada data pribadi.

### Kenapa token disimpan di cookie httpOnly, bukan localStorage?

Token di localStorage bisa dibaca script apa pun yang berjalan di halaman (risiko XSS). Cookie httpOnly hanya dikirim
browser ke server Next.js; server yang memanggil backend. Bonusnya, browser tidak pernah memanggil backend langsung,
jadi backend tidak perlu CORS. Refresh token backend sekali pakai, sehingga refresh dilakukan di satu tempat
(`proxy.ts` + `lib/auth/refresh.ts`) dan refresh bersamaan untuk token yang sama dipakai bersama.

## 33a. Revisi terbitkan website: alamat orgspace.app/{nama-website} (19 Oktober 2026)

### Alur
1. Di editor template, buka **Export → Publish Langsung**. Field **Nama website** langsung terisi saran dari nama project
   (`GET /api/projects/publish-direct/slug?name=...`).
2. Saat user mengetik, app menunggu 500 ms lalu mengecek nama itu ke server. Nama yang dipakai website lain, dicadangkan
   (`admin`, `api`, ...), atau formatnya salah ditolak dengan alasannya. Tombol terbit nonaktif selama nama ditolak.
3. `POST /api/projects/publish-direct` membangun rilis lalu mengembalikan `url = {SITES_HOSTING_URL}/{slug}`.
4. OrgSpace-Hosting (`/[slug]`) membaca `GET /api/public/sites/render/{slug}` lalu menampilkan HTML template.

### Keputusan Aris
| Keputusan | Alasan |
|---|---|
| Alamat berbentuk path, bukan subdomain | Satu domain `orgspace.app` cukup satu sertifikat HTTPS; `{slug}.orgspace.app` tidak dipakai lagi |
| Nama dipilih user, terkunci setelah terbit pertama | Link yang sudah dibagikan (QR, grup WA) tidak boleh putus |
| Data contoh dihapus dari website asli | Berita "Pelantikan Pengurus" dan prestasi "Budi Santoso" dulu tampil di website sungguhan jika organisasi belum punya data |

### Yang ikut diperbaiki
- `resolve-domain` dulu memetakan host apa pun ke slug dari awalan host (`osis.sch.id` → slug `osis`). Sekarang hanya
  domain kustom aktif yang dikenali.
- Tanggal berita memakai tanggal terbit berita, bukan tanggal hari ini.
- Judul halaman bawaan memakai nama website, bukan "Ruang Pribadi X — Website Resmi".
- Bug ruang kerja salah: dulu publish langsung selalu masuk ruang pribadi ("My Organisasi"), walau diterbitkan dari
  BEM. Sekarang app mengirim ruang kerja aktif untuk website baru, dan `projectId` untuk website yang sudah ada.
  Dengan `projectId`, server memperbarui project itu di ruang kerjanya sendiri (ruang kerja aktif diabaikan), jadi
  website tidak pindah ruang kerja dan tidak terduplikasi walau namanya diganti di editor.

### Domain kustom (revisi 19 Oktober 2026)
| Masalah | Perbaikan |
|---|---|
| `verify?bypassDns=true` bisa dipakai siapa saja → domain orang lain bisa diaktifkan tanpa bukti | Bypass hanya berlaku jika `app.sites.allow-dns-bypass=true` (hanya `application-dev.yml`); tombol "Aktifkan Langsung" hanya di build debug |
| Klaim pending orang lain membuat pemilik asli tidak bisa mendaftar (hostname UNIQUE) | V28: unik hanya untuk domain aktif; klaim pending tidak menghalangi, yang lolos cek DNS duluan yang aktif |
| `osis.sch.id`, `nama.my.id` dianggap subdomain ("CNAME osis") | Akhiran publik dikenali (`InternetDomainName` dari Guava, sudah ikut Google API Client): domain utama → `A @ {IP}`, subdomain → `CNAME {sub}`; host TXT relatif ke zona DNS |
| App menampilkan link bawaan lama `slug.orgspace.site` / domain kustom sebagai link bawaan | `DomainResponse.defaultUrl` dari server |
| Di domain kustom, link `/{slug}` menjadi `/{slug}/{slug}` (404) | Middleware Hosting tidak menambah slug dua kali |

Konfigurasi server: `SITES_PUBLIC_IP` (record A) dan `SITES_CUSTOM_TARGET` (CNAME) di `.env`.

### Modul dinamis website (revisi 19 Oktober 2026)
| Masalah | Perbaikan |
|---|---|
| Build menghapus semua `data-ws-*` → Hosting tidak bisa mengisi berita, koleksi, login, role | Build hanya membuang penanda editor; `data-ws-*` tetap ada dan diisi Hosting setiap halaman dibuka |
| Berita contoh ("Pelantikan Pengurus") ikut tayang di website asli | Tidak ada lagi data contoh; kosong → `data-ws-empty` |
| Token Portal Pengurus = token app penuh, disimpan di localStorage domain bersama | Token portal punya klaim `site` (8 jam): ditolak API app dan website lain |
| Template bisa memuat `onerror=`/`javascript:` yang membaca sesi pengurus website lain | Dihapus saat build (`SiteBuildService.stripMarkingAttributes`); `data-ws-link`/foto dari data hanya http(s)/mailto/tel/relatif |
| "Tambah pengurus" membuat akun baru berpassword `password123` | Hanya akun OrgSpace yang sudah ada |
| Semua `<form>` ikut dikirim sebagai "pendaftaran" | Hanya `form[data-ws-form]` |
| `data-ws-limit` dan `data-ws-role` lolos cek upload tapi tidak berfungsi | Diterapkan di `TemplateRenderer` |
| Modul kustom harus diketik manual di portal | `SiteRenderResponse.modules` (nama → field) mengisi form portal otomatis |
| Form publik tanpa batas | Maks 30 isian × 5.000 karakter, nama form `[a-z0-9_-]` |

Contoh template semua modul (paket unduhan dokumentasi): `../OrgSpace-Website/contoh-modul-orgspace/`. Aturan baru untuk provider: migrasi V29
(artikel `modul-bawaan-orgspace`).

### Website user dengan JavaScript (sandbox, 19 Oktober 2026)
Keputusan Aris: JavaScript template harus jalan agar website organisasi interaktif. OrgSpace-Hosting menyajikan
file asli template (`/{slug}/`, `/{slug}/tentang.html`, `css/`, `js/`, `img/`) dengan header
`Content-Security-Policy: sandbox allow-scripts ...` tanpa `allow-same-origin`.

| Dampak | Keterangan |
|---|---|
| JS template jalan | Menu HP, slider, tab, Tailwind CDN, Alpine, Swiper, AOS |
| Banyak halaman jalan | Link relatif `tentang.html` → `/{slug}/tentang.html` (alamat beranda diberi "/" di akhir) |
| Aman antar-website | Halaman berjalan sebagai origin anonim: tidak bisa membaca token Portal Pengurus/website lain |
| Penyimpanan browser sementara | `localStorage`/cookie diganti versi memori agar script tidak error; hilang saat halaman ditutup |
| Halaman publik selalu tamu | `data-ws-auth="logout"/"status"` dan `data-ws-role` tidak lagi menampilkan sesi pengurus |
| CORS hanya di Hosting | `/api/forms/...` ber-CORS `*` (tanpa cookie/token); backend tetap tanpa CORS |
| Mode rakit sendiri | Pindah ke `/rakit/{slug}`; slug `rakit` dicadangkan |

### Statistik, profil organisasi, foto editor, dan template Sinergi (19 Oktober 2026)
Target versi awal (keputusan Aris): provider bebas merancang tampilan & interaksi website memakai modul bawaan atau
modul kustom; pembuat website mengubah teks, foto, dan warna (bukan layout) lalu langsung online, termasuk di domain sendiri.

| Bagian | Cara kerja |
|---|---|
| `data-ws-stat` | `SiteRenderResponse.stats`: jumlah item tiap modul kustom, `pengurus` (anggota ruang kerja), `berita`, `form.{nama}` (jumlah isian; isi tetap rahasia). Nama bawaan menang jika bentrok dengan nama modul. |
| `data-ws-org` | `SiteRenderResponse.org`: nama, singkatan, kategori, institusi, kota, alamat, email, WhatsApp, Instagram, TikTok, YouTube, logo. Ruang pribadi hanya `nama`. Logo disajikan Hosting di `/{slug}/_media/logo`. Profil kosong disembunyikan di website terbit. |
| Data untuk script | `window.orgspace.data` kini juga berisi `stats` dan `org`. |
| Cek upload | `HtmlRules`: nilai `data-ws-stat` harus `[a-z0-9_-]{2,40}` (boleh diawali `form.`), `data-ws-org` dari daftar di atas; modul `statistik` terdeteksi. |
| Foto dari editor HP | Dulu foto yang diganti di editor dikirim sebagai path lokal HP (`images/x.webp`) dan tidak pernah terunggah, jadi rusak di website. Kini Publish Langsung mengirim multipart (`request` + `images`); server menyimpan foto sebagai aset project lalu build menulis `/{slug}/_media/{id}`. Batas `max-request-size` naik ke 25 MB. |
| Modul di halaman lain | Deteksi modul untuk Portal membaca semua halaman rilis (dulu hanya `index.html`, jadi modul `struktur` di `tentang.html` tidak muncul di Portal). |
| Runtime Hosting | Perbaikan: regex tanggal & WhatsApp di dalam template string TypeScript butuh `\\d`, bukan `\d` (sebelumnya tanggal tidak pernah diformat). |

Template contoh **Sinergi** (`OrgSpace-Website/contoh-modul-orgspace/template-sinergi/`): 2 halaman, modul program,
prestasi, agenda, pengumuman, galeri, testimoni, FAQ, struktur, form pendaftaran 2 langkah & aspirasi, statistik dan
profil organisasi, tema gelap, animasi scroll, tanpa library. Lolos pengecekan tanpa error maupun peringatan; 36 isian
editor dan 3 variabel tema (`--primary`, `--accent`, `--radius`).

### Template Creative Crew & perbaikan "dipakai N kali" (19 Oktober 2026)
Template `OrgSpace-Templates/creative-crew/` (6 halaman, modul `karya`/`divisi`/`kru`/`layanan`/`alat`, form `kolaborasi` &
`oprec`) diupload sebagai provider, diterbitkan ke `creative-crew`, diisi lewat API Portal Pengurus, lalu dicek di browser.

| Temuan | Perbaikan |
|---|---|
| Angka "dipakai N kali" di galeri dan statistik provider selalu 0 untuk website yang diterbitkan, karena event `download` hanya dikirim app saat export ZIP | `SitePublishService.countTemplateUse`: setelah build berhasil (Publish Langsung maupun terbit biasa), server mencatat event `download` sekali per project lewat `TemplateEventService.record` (template harus tayang, pemakaian oleh provider sendiri tidak dihitung). Test: `SitePublishIntegrationTest.publishingFromAnotherProvidersTemplateCountsAsUsedOnce`. Batasan: project yang diterbitkan **dan** diexport ZIP dihitung 2 kali karena id project di app (Room) berbeda dengan id di server. |
| `next dev` Hosting membuat alamat `/{slug}` berputar redirect setelah `next.config.ts` dimuat ulang (mis. saat pindah branch) | Bukan bug kode; restart `next dev`. Build produksi tidak terpengaruh. |

### Dokumentasi provider & paket AI agent dirapikan (19 Oktober 2026)
Paket unduhan `OrgSpace-Website/public/downloads/contoh-modul-orgspace.zip` (sumber: `OrgSpace-Website/contoh-modul-orgspace/`)
dicocokkan ulang dengan aturan cek upload di backend (`CheckRule`, `application.yml` `app.upload`):

| Bagian | Perubahan |
|---|---|
| `docs/04-membuat-fitur-kustom.md` (baru, juga artikel web `/docs/membuat-fitur-kustom`) | Konsep fitur = modul + CSS + JS, siapa mengisi apa, pilih jenis isi, bisa vs tidak bisa (+ alternatif), rancangan per halaman, resep JS (halaman terpisah, agenda, filter, pencarian, lightbox, FAQ, statistik), persiapan Tandai & tema, langkah upload. |
| `AGENTS.md` | Bagian konsep produk, Sinergi jadi rujukan utama, rencana halaman/modul sebelum kode, aturan yang dulu tidak tertulis (versi CDN lengkap, daftar library, tanpa `fetch` ke situs luar, tanpa `import` CDN di JS, maks. 10 halaman, 10 MB per file, atribut khusus app), checklist lebih lengkap, laporan saran isian Tandai & variabel tema. |
| `docs/01–03` | Koreksi: `fetch()` ke API luar ditolak (`EXT_FETCH`, dulu ditulis boleh), Animate.css tidak ada di daftar library, kode error `NO_INDEX` (dulu `MISSING_INDEX_HTML`), Tailwind Play CDN & Google Fonts = peringatan, batas halaman/file, banyak halaman dengan modul yang sama. |
| Web `/docs` | Salinan dokumentasi panjang yang usang di halaman indeks (field berita `gambar`/`link`, `data-ws-auth="status"/"logout"`) dihapus; diganti kartu unduh paket. Isinya sudah ada di artikel masing-masing. |

### Template demo lama dihapus (19 Oktober 2026)
Template statis tanpa modul `data-ws-*` (Profil Sekolah, UMKM Kuliner, Portofolio Minimal dari seeder) tidak dibuat lagi oleh
`DemoTemplateSeeder`; seeder hanya membuat 4 template status wizard Upload. `DemoPackages` + paketnya pindah ke scope test
(dipakai test galeri, paket, dan project). `WebsiteSeeder` tidak lagi menghubungkan website contoh ke "Profil Sekolah".

Membersihkan database dev lama (backend dimatikan dulu). Website yang sudah terbit tetap tayang dari file rilisnya, tapi
project yang memakai template terhapus tidak bisa dibuka di editor lagi (`source_template_id` menjadi kosong):
```sql
-- Lihat dulu template yang tidak punya modul / duplikat, lalu hapus per id:
SELECT id, name, status FROM templates ORDER BY created_at;
DELETE FROM templates WHERE id IN ('...');   -- pengecekan, event, notifikasi ikut terhapus (ON DELETE CASCADE)
```
Lalu hapus folder `backend/uploads/templates/{id}` yang sama.

### Portal Pengurus: modul kustom lengkap (19 Oktober 2026)
| Fitur | Cara kerja |
|---|---|
| Jenis field | `SiteRenderResponse.modules` kini `nama → field → jenis`. `<img data-ws-field>` = `gambar`, `data-ws-link` = `link`, `data-ws-type="paragraf"/"angka"/"tanggal"` = jenis itu, selain itu `teks`. Portal menampilkan isian yang sesuai (textarea, angka, pilih tanggal, link, unggah foto). |
| Edit item | `PUT /api/public/sites/{slug}/admin/collections/{modul}/{itemId}` mengganti seluruh isi item |
| Urutkan | Tombol naik/turun → `PUT .../collections/{modul}/order` `{ ids: [...] }`; daftar harus lengkap agar urutan tidak kacau saat dua pengurus mengubah bersamaan |
| Foto | `POST /api/public/sites/{slug}/admin/media` (multipart `file`) disimpan sebagai aset project (`project_assets`, ikut kuota ruang kerja). Foto diperkecil di browser (1600 px, JPEG) karena batas 1 MB. Disajikan publik di `/{slug}/_media/{id}` (Hosting → `GET /api/public/sites/{slug}/media/{id}`, hanya aset project website itu). |
| Tampil di website | `tanggal` 2026-10-19 → "19 Oktober 2026"; `paragraf` mempertahankan baris baru |
| Isian dibersihkan | `cleanItemData`: teks di-trim, kosong dibuang, maks 30 field × 5.000 karakter |

Perbaikan ikut: PUT/DELETE `/api/public/sites/**` dulu ditolak filter Security (token portal bukan token app), jadi hapus
item/berita/pengurus dari Portal gagal 401. Sekarang diizinkan di filter; controller tetap memeriksa token portal.

### Perbaikan UX app, template Pramuka, dan panduan (20 Oktober 2026)
Template **Pramuka Tunas Rimba** (`OrgSpace-Templates/pramuka-tunas-rimba/`, 8 halaman, modul `agenda`/`jadwal`/`galeri`/
`prestasi`/`pembina`, berita `kegiatan`, form `pendaftaran`) diupload lewat fitur Upload app, diterbitkan ke
`pramuka-tunas-rimba`, lalu diuji lewat API Portal Pengurus dan pengunjung (14 dari 15 skenario lulus; approve pendaftar
belum ada fiturnya). Gambar template ilustrasi buatan sendiri (PIL), tanpa foto anak asli dan tanpa lambang resmi.

| Temuan | Perbaikan |
|---|---|
| Tab Website berkedip setiap dibuka/kembali dari halaman kelola: `refresh()` mengosongkan daftar sebelum data baru datang | `WebsitesViewModel`: daftar lama dipertahankan sampai hasil datang; dikosongkan hanya saat pindah ruang kerja |
| Kartu website & Lanjutkan tanpa foto | `WebsiteQueries`: thumbnail project kosong → pakai `templates.thumbnail_url` template asal |
| Kartu Template populer di Beranda tanpa foto | `item_gallery_card.xml` + `GalleryAdapter.cards` memuat thumbnail |
| Tab Profil kadang "muncul dari atas" (bagian user tampil belakangan) | `fragment_creator_profile`: isi disembunyikan sampai user pertama terbaca |
| Transisi layar awal → dashboard tidak terlihat (main thread macet ±1,2 dtk membuat 4 tab sekaligus) | `ui/common/DashboardPager`: transisi ditunda sampai tab pertama siap, tab lain dibuat setelah transisi |
| Daftar geser samping di Beranda direbut ViewPager2 | `ui/common/PagerAwareSwipe` dipakai `continue_list`, `recommend_list`, dan chip filter |
| Tab Template berkedip (skeleton) saat pertama dibuka | `GalleryFragment`: daftar dimuat saat tab dibuat di belakang layar |
| "Tandai semua" ikut menandai isi modul dinamis (`data-ws-item`, `data-ws-org`, …) | `assets/upload/mark.js` `suggest()` melewati elemen modul |
| "Hubungkan" hanya menghubungkan satu elemen per ketukan | `UploadMarkFragment`: "Hubungkan semua" menghubungkan semua kembaran sekaligus lalu bar saran hilang |
| Font template (`@font-face`) tidak pernah termuat di website tayang (halaman sandbox ber-origin anonim, font butuh CORS) | `OrgSpace-Hosting/src/lib/site-page.ts` `serveAsset`: `Access-Control-Allow-Origin: *` |
| Panduan Terbitkan, Domain sendiri, Mengonlinekan ZIP masih "Segera hadir" | Isi ditulis di `strings_home.xml`; panduan Ajak pengurus lain punya tombol **Undang anggota sekarang** (membuka Anggota + lembar undangan) |

Belum dibangun: status/approve pendaftar di Kotak Masuk Portal, ganti ZIP pada draft upload, versi template (perbaikan
template baru berlaku setelah upload ulang). Chip thumbnail "Otomatis" di langkah Info tidak tampil terpilih (belum diperbaiki).

## 33b. Keamanan: validasi isi saat publish langsung (26 Oktober 2026)

**Masalah:** `POST /api/projects/publish-direct` menyimpan `content` dari HP tanpa `ContentValidator`. Nilai `theme`
ditulis ke `<style id="orgspace-theme">`, dan jsoup **tidak** meng-escape isi `<style>`. Nilai seperti
`red;}</style><script>...</script>` menjadi script di website tayang. Semua website ada di satu domain
(`orgspace.app/{slug}`), jadi script itu bisa membaca token Portal Pengurus website lain dari browser. `styles` dan
`image` masuk ke atribut `style`/`url('...')`: tidak bisa menjadi script (atribut di-escape), tetapi bisa menyisipkan CSS.

**Perbaikan:**
| Lapisan | Isi |
|---|---|
| Pintu masuk (`SitePublishService.publishDirect`) | Isi divalidasi `ProjectService.validateContent` (aturan sama dengan `PUT /projects/{id}/content`) setelah foto terunggah. Gagal → 400 `VALIDATION_ERROR`, tidak ada yang tersimpan. |
| Foto yang filenya tidak ada di HP | Keputusan Aris: isian foto dibuang, website memakai foto contoh template, publish tetap jalan. Kunci isiannya dikembalikan di `missingImages`; app menampilkan banner peringatan berisi label fotonya di layar "Website Berhasil Diterbitkan" (`PublishSuccessDialog`) agar user memilih ulang foto lalu terbit lagi. |
| Penjaga kedua (`SiteBuildService`) | Saat build, nilai tema/warna/angka/gambar dicek lagi (`ContentValidator.isSafe*`, `isAssetRef`). Yang tidak lolos dilewati, karena isi lama di database mungkin sudah tercemar. |

**Cek data lama** (jalankan di database production, lalu terbitkan ulang website yang muncul):
```sql
SELECT p.id, p.name, t.key, t.value
  FROM projects p, jsonb_each_text(coalesce(p.content->'theme', '{}')) t
 WHERE t.value !~ '^#[0-9a-fA-F]{6}$' AND t.value !~ '^\d{1,3}(\.\d{1,2})?(px|rem|em|%)$';
```

## 33c. Penyimpanan rilis: publish ulang tidak menggandakan ukuran (26 Oktober 2026)

**Masalah:** setiap publish menyalin seluruh website ke `data/sites/data/{siteId}/releases/{versi}/`, walau yang
berubah hanya satu teks. Rilis lama tidak pernah dihapus dan tidak dihitung kuota, jadi disk tumbuh tanpa batas
(template 20 MB × 30 kali publish = 600 MB untuk satu website).

**Perbaikan (`SiteBuildService` + `SiteStorage`):**
| Langkah | Isi |
|---|---|
| File yang sama dipakai bersama | Sebelum hasil build dipindah ke folder rilis, setiap file dibandingkan dengan file di rilis aktif (`Files.mismatch`). Jika isinya sama persis, file diganti **hardlink** ke file lama (`SiteStorage.linkUnchangedFiles`). Folder rilis tetap utuh, tetapi isi file itu tersimpan sekali di disk. Publish ulang hanya menambah ruang sebesar file yang berubah (biasanya HTML dan foto baru). |
| Retensi D4 | Setelah publish berhasil, hanya 3 rilis terakhir + rilis aktif (jika berbeda) yang disimpan (`app.sites.keep-releases`, bawaan 3). Baris `site_releases` dihapus di transaksi yang sama; foldernya dihapus setelah transaksi berhasil (`afterCommit`). |

**Kenapa hardlink aman:** satu isi file di disk bisa punya beberapa nama (path). Isi baru benar-benar hilang setelah
nama terakhirnya dihapus. Jadi menghapus `releases/1/` tidak merusak `releases/4/` yang menautkan file yang sama.
Syaratnya, folder rilis tidak pernah diubah setelah dibuat, dan semua rilis ada di satu disk. Di sistem file tanpa
hardlink (mis. FAT), file tetap disalin biasa; publish tetap jalan, hanya tidak hemat ruang.

**Paket template provider tidak tersentuh:** `uploads/templates/{templateId}/package.zip` adalah sumber setiap
build; rilis hanyalah hasil masakannya. Menghapus rilis lama tidak memengaruhi galeri, user lain, maupun isi editor
(tabel `projects`).

**Rilis lama yang sudah ada** di server dihapus otomatis saat website itu dipublish lagi.

### Cara menyajikan website: hanya lewat OrgSpace-Hosting (keputusan Aris, 26 Oktober 2026)

Rancangan awal (`alur-publish-website.md` 2.2–2.4) memakai Caddy `file_server` yang membaca symlink
`{SITES_ROOT}/hosts/{host}` → folder rilis. Sejak revisi 19 Oktober, website disajikan OrgSpace-Hosting
(`orgspace.app/{slug}`), dan hasil build bergantung padanya: foto di `/{slug}/_media/{id}`, data modul dinamis yang
disisipkan saat halaman diminta, formulir lewat `/api/...`, serta header sandbox. Lewat `file_server` ketiganya rusak.

Karena itu kode symlink `hosts/` dihapus (`SiteBuildService`, `SitePublishService.unpublish/republish`,
`SiteDomainService.verify/removeDomain`). Uji di dev DB sebelum dihapus: website dan domain kustomnya tetap tayang
saat folder `hosts/` disembunyikan, dan HTML yang tayang sama dengan rilis aktif walau symlink domain kustom masih
menunjuk rilis lama.

```
Browser → Caddy (HTTPS; sertifikat domain kustom via /internal/caddy/ask) → OrgSpace-Hosting :3001 → backend :8080
```

Contoh konfigurasi Caddy: `docs/deploy/Caddyfile`. Jalur backend `/sites/**` (penyaji lama tanpa sandbox) dan
`/internal/**` ditutup di domain API. Folder `hosts/` lama di laptop dev boleh dihapus.

## 33d. Pembersih foto yatim (26 Oktober 2026)

**Masalah:** foto website (`project_assets`) tidak pernah dihapus. Foto lama yang diganti user, atau foto Portal
yang diganti/dihapus, tetap tersimpan selamanya dan **ikut dihitung kuota** 300 MB per ruang kerja. File di disk dari
project/organisasi yang dihapus juga tertinggal (barisnya hilang lewat `ON DELETE CASCADE`, filenya tidak).

**Perbaikan:** job otomatis `ProjectAssetCleanup` di dalam backend (`@Scheduled`, setiap hari **03.30** zona
`APP_TIMEZONE`, setengah jam setelah `UploadMaintenance`). Tidak perlu cron atau perintah manual di VPS; log-nya:
`journalctl -u orgspace-backend | grep "foto yatim"`.

| Tahap | Isi |
|---|---|
| 1. Baris | Satu `DELETE` menghapus baris yang berumur > 24 jam dan **tidak dirujuk** di: isi project, thumbnail, favicon/gambar share, cadangan isi, snapshot rilis yang disimpan, item koleksi Portal, berita |
| 2. File | File di folder aset yang tidak dirujuk baris mana pun dan tidak diubah > 24 jam dihapus (`ProjectAssetStorage.deleteFilesNotIn`) |

- **Jeda 24 jam:** foto diunggah lebih dulu daripada isi yang merujuknya disimpan (editor, Portal).
- **File dipakai bersama:** nama file = `{organisasi}/{sha256}`, jadi foto yang sama di beberapa website satu
  organisasi hanya satu file. File baru dihapus setelah baris terakhirnya hilang. Saat file dipakai ulang,
  `write()` memperbarui waktu ubahnya agar tidak terhapus di sela unggahan yang belum di-commit.
- **Kuota** dihitung per file unik (`DISTINCT ON (storage_path)`), sehingga foto yang sama tidak terhitung ganda.
- **Tempat baru yang menyimpan id/URL foto wajib ditambahkan ke `ProjectAssetCleanup.ORPHAN_ROWS`**, kalau tidak
  foto yang masih tampil ikut terhapus.

## 33e. Data formulir pengunjung hanya untuk Pemilik & Admin (26 Oktober 2026)

**Masalah:** aturan `revisi-fondasi-orgspace.md` 3.1 ("Lihat dan unduh Data masuk": Pemilik ✓, Admin ✓, Editor —)
sudah ada sebagai `OrgAction.VIEW_SUBMISSIONS`, tetapi tidak dipakai. Editor bisa membaca nama, kelas, dan nomor
WhatsApp pendaftar lewat app (`GET /api/projects/{id}/submissions` memakai `OrgAction.VIEW`) dan lewat Portal
Pengurus (`GET /api/public/sites/{slug}/admin/submissions` hanya memeriksa "anggota"). Portal juga mengembalikan
entity `FormSubmission` apa adanya, termasuk **IP dan User-Agent** pengunjung.

**Perbaikan:**
- `SitePublishService.getSubmissions` memakai `OrgAction.VIEW_SUBMISSIONS` (Editor → 403 `ROLE_NOT_ALLOWED`).
- Endpoint Portal memanggil `SitePublishService.getSubmissions` yang sama, jadi aturan peran dan bentuk respons
  (`FormSubmissionResponse`, tanpa IP/User-Agent) hanya ada di satu tempat.
- Portal Pengurus (OrgSpace-Hosting `src/components/PortalPengurus.tsx`, dulu `[slug]/admin/page.tsx`): tab "Kotak Masuk Form" disembunyikan untuk Editor,
  kartu "Formulir Masuk" di Ringkasan tetap menampilkan jumlah tetapi tidak bisa diklik.

## 33f. Publish langsung tidak lagi menimpa website lain bernama sama (26 Oktober 2026)

**Masalah:** jika HP tidak mengirim `projectId` (selalu terjadi untuk website baru dari template), `publishDirect`
mencari project menurut **nama** di ruang kerja tujuan dan menimpa isinya. Dua anggota (atau satu user) yang membuat
website dari template yang sama → nama sama → website pertama tertimpa isi website kedua, dan slug pilihan pembuat
kedua diabaikan. Penimpaan ini juga melewati kunci edit. `checkSlug` mencocokkan nama dengan cara yang sama, sehingga
website baru "mewarisi" slug terkunci milik website lain.

**Perbaikan:**
| Sisi | Isi |
|---|---|
| Backend `publishDirect` | Tanpa `projectId` = selalu website baru, nama unik lewat `WebsiteService.uniqueName` ("Nama (2)"). Dengan `projectId`, terbit ditolak `PROJECT_LOCKED` jika anggota lain sedang memegang kunci edit aktif (`ProjectLocks.requireFreeFor`). |
| Backend `checkSlug` | Tanpa `projectId` = website baru (tidak ada slug terkunci). `ProjectRepository.findByOrganizationIdAndName` dihapus. |
| Android | Kolom baru `projects.server_project_id` (Room versi 4, auto-migrasi dari 3). Diisi setelah terbit pertama (atau saat baris project dibuat jika terbit sebelum perubahan pertama), lalu dipakai editor sebagai `projectId` untuk terbit berikutnya. Project hasil duplikat di HP sengaja tidak mewarisi ID ini. |

**Catatan peralihan:** project di HP yang sudah pernah terbit sebelum perubahan ini belum menyimpan ID server. Terbit
pertama dari project itu membuat website baru; untuk memperbarui website lama, buka dari halaman kelola website.

## 33g. Keamanan login dan pengurus Portal (26 Oktober 2026)

**Masalah:**
1. Login app (`POST /api/auth/login`, juga dipakai portal web untuk akun admin) dan login Portal Pengurus
   (`POST /api/public/sites/{slug}/auth/login`) tidak punya batas percobaan.
2. Login Portal membalas `NOT_ORG_MEMBER` hanya jika password **benar**, sehingga Portal website mana pun bisa dipakai
   menguji tebakan password akun OrgSpace siapa saja. Lama respons juga membedakan email terdaftar/tidak.
3. Portal bisa memasukkan akun OrgSpace mana pun ke organisasi lewat email tanpa persetujuan; pesan "email belum
   punya akun" membocorkan email yang terdaftar.

**Perbaikan:**
| No | Isi |
|---|---|
| 1 | `AttemptLimiter.checkLogin(ip, email)`: maks **10/menit per email** (`app.auth.login-max-per-email`) dan **30/menit per IP** (`app.auth.login-max-per-ip`, lebih longgar karena satu sekolah bisa berbagi IP). Berlaku untuk login app dan Portal, dengan hitungan per email yang sama. Lewat batas → 429 `TOO_MANY_ATTEMPTS`. Kunci yang tidak dipakai 10 menit dibuang dari memori tiap 5 menit. IP asli di belakang Caddy dibaca lewat `server.forward-headers-strategy: native` di `application-prod.yml` (bagian 33i). |
| 2 | Login Portal memakai `AuthService.verifyLocalPassword` (hash palsu yang sama dengan login app). Email tidak ada, password salah, dan "bukan pengurus" mendapat jawaban identik: 401 `INVALID_CREDENTIALS` "Email atau password salah, atau akun ini bukan pengurus website ini." |
| 3 | `POST /api/public/sites/{slug}/admin/members` dihapus. Gantinya `POST/GET/DELETE /api/public/sites/{slug}/admin/invitations[/{id}]` yang memakai `InvitationService` (kode undangan app). Penerima menjadi pengurus hanya setelah memasukkan kode di app (Gabung organisasi). Portal: form "Undang Pengurus" (pilih peran → kode + tombol salin + cara memakai); isian password sementara dihapus. |

**Batasan:** hitungan percobaan disimpan di memori satu proses (cukup selama backend satu salinan). Penyerang yang
terus menebak satu email ikut menahan login pemilik email itu, paling lama satu menit setelah serangan berhenti.

## 33h. Tidak ada alamat localhost di production (26 Oktober 2026)

**Masalah:** Portal Pengurus dialihkan ke `http://localhost:3001/{slug}/admin` yang tertulis langsung di
`PublicSiteController`. Selain itu, jika variabel alamat lupa diisi di server, backend, Hosting, dan portal web diam-diam
memakai nilai bawaan localhost (link website yang dikirim ke app, Portal Pengurus di browser, portal web di Vercel).

**Perbaikan: gagal sejak awal (fail fast).** Di laptop localhost tetap dipakai otomatis; di production program
menolak jalan dan menyebut variabel yang kurang.
| Bagian | Isi |
|---|---|
| Backend | Redirect Portal memakai `SITES_HOSTING_URL`. `application-prod.yml` membuang nilai bawaan localhost; `ProductionConfigCheck` (`@Profile("prod")`) menolak startup jika `SITES_HOSTING_URL`, `SITES_DOMAIN`, `SITES_PUBLIC_IP`, `SITES_CUSTOM_TARGET`, atau `GITHUB_REDIRECT_URI` kosong/localhost. Catatan: placeholder tanpa nilai saja tidak cukup, karena Spring Boot membiarkannya sebagai teks `${NAMA}` saat mengikat properti. |
| OrgSpace-Hosting | Semua alamat di `src/lib/config.ts` (dulu 7 nilai cadangan tersebar). `next.config.ts` menghentikan `npm run build` production jika `BACKEND_API_URL`, `NEXT_PUBLIC_BACKEND_URL`, `NEXT_PUBLIC_PORTAL_URL`, atau `NEXT_PUBLIC_HOSTING_DOMAIN` kosong. Middleware membaca domain utama dari `NEXT_PUBLIC_HOSTING_DOMAIN` (dulu `orgspace.app` tertulis langsung). |
| OrgSpace-Website | `next.config.ts` menghentikan build production (Vercel) jika `ORGSPACE_API_URL` kosong. |
| Lain-lain | Jumlah rilis yang disimpan dibaca dari `app.sites.keep-releases` (dulu angka 3 di `SiteBuildService`). |

## 33i. IP asli pengunjung dan batas formulir publik (26 Oktober 2026)

**Masalah:** di production backend ada di belakang Caddy (dan Hosting untuk formulir), sehingga
`request.getRemoteAddr()` selalu `127.0.0.1`. Akibatnya batas login per IP (33g) berlaku untuk **semua user sekaligus**
(saat ramai semua orang mendapat "Terlalu banyak percobaan"), IP pengirim formulir tidak bisa dilacak, dan formulir
publik tidak punya batas sama sekali (bot bisa membanjiri kotak masuk).

**Perbaikan:**
- `application-prod.yml`: `server.forward-headers-strategy: native`. Tomcat memakai IP dari `X-Forwarded-For` hanya
  jika request datang dari proxy internal (127.0.0.1, jaringan privat); Caddy menimpa header itu, jadi pengunjung
  internet tidak bisa memalsukan IP. Ditulis di yml (bukan environment) agar tidak terlewat saat deploy.
- Formulir publik: `AttemptLimiter.checkFormSubmission` maks **30 kiriman/menit per IP per website**
  (`app.forms.max-per-ip-per-minute`); lewat batas → 429 `TOO_MANY_ATTEMPTS`. 30 dipilih Aris agar satu kelas di lab
  komputer (satu IP) bisa mendaftar bersamaan.
- Test `ForwardedClientIpIntegrationTest` memakai HTTP sungguhan (mode `native` dikerjakan Tomcat, tidak lewat MockMvc).
- Pesan untuk pengunjung (tampil di bawah formulir website lewat `site-runtime.ts`/`DynamicForm`): "Terlalu banyak
  kiriman dari jaringan ini. Tunggu sekitar 1 menit, lalu kirim lagi." Isian formulir tidak dikosongkan.

### Uji Caddy di laptop
`docs/deploy/uji-caddy-lokal.sh <slug> [domain-kustom]` menjalankan salinan Caddyfile production di port 8880/8443
(tanpa sudo, sertifikat lokal) lalu memeriksa: API ke backend, `/sites/*` dan `/internal/*` ditutup, website dan
domain kustom ke Hosting dengan isi yang sama, dan domain tak terdaftar ditolak `ask`. Diuji 26 Oktober 2026 dengan
Caddy v2.11.7: semua lolos, termasuk rantai IP Caddy → Hosting → backend (`X-Forwarded-For` palsu dari pengunjung
diabaikan) dan batas 30 kiriman formulir.

## 33j. Nonce Google: setiap ID token hanya bisa dipakai sekali (26 Oktober 2026)

**Masalah:** ID token Google berlaku sekitar 1 jam dan backend menerimanya berkali-kali. Siapa pun yang mendapat
salinannya bisa masuk sebagai pemiliknya tanpa HP-nya selama token belum kedaluwarsa.

**Perbaikan (seperti absen: nama dicoret setelah hadir):**
1. App meminta nonce: `POST /api/auth/google/nonce` (tiket `GOOGLE_NONCE`, hash disimpan, berlaku 5 menit, dibatasi
   30/menit per IP).
2. `GoogleSignInHelper` memasang nonce ke `GetSignInWithGoogleOption.setNonce(...)`; Google menanamnya di dalam ID token
   dan ikut menandatanganinya (tidak bisa diganti).
3. `GoogleTokenVerifier` mewajibkan nonce itu ada di daftar server, lalu mencoretnya di transaksi sendiri
   (`consumeNow`), sehingga tetap terpakai walau login sesudahnya gagal. Berlaku untuk login Google dan menyambungkan
   Google dari Pengaturan.

Android: `AuthViewModel.startGoogle()` dan `SettingsViewModel.startLinkGoogle()` meminta nonce dulu (pola sama dengan
`startGitHub()`), lalu layar membuka pilihan akun Google. Test: `GoogleNonceIntegrationTest` (sekali pakai, tanpa/palsu
ditolak, tetap tercoret walau transaksi dibatalkan, pembersihan tiket kedaluwarsa).

## 33k. Publish langsung hanya dari template yang tayang (26 Oktober 2026)

**Masalah:** galeri, pembuatan website dari app, dan unduh paket sudah hanya menerima template `published` dari
provider aktif. Tetapi `POST /api/projects/publish-direct` memakai `sourceTemplateId` dari request tanpa memeriksa
status, lalu build mengekstrak `package.zip` template itu. Paket tidak dihapus saat template diturunkan, jadi request
buatan sendiri bisa membuat website baru dari template `disabled` (yang mungkin diturunkan karena isinya berbahaya).
ID template asal-asalan diam-diam menjadi halaman bawaan.

**Perbaikan (`SitePublishService.publishDirect`):**
- Website baru: `sourceTemplateId` wajib lolos `TemplatePackageService.visible` (aturan galeri); selain itu 404.
- Website lama: template asal tidak bisa diganti lewat publish ulang (400 `VALIDATION_ERROR`). Jika templatenya
  kemudian diturunkan, website lama **tetap boleh** diterbitkan ulang (keputusan Aris), agar organisasi yang tidak
  bersalah tidak terkunci.

## 33l. Daftar/login pertama yang terkirim dua kali tidak lagi error 500 (26 Oktober 2026)

**Masalah:** daftar email dan login pertama Google/GitHub memakai pola "cek dulu, lalu simpan". Dua request dengan
email/identitas yang sama yang tiba hampir bersamaan (tombol diketuk dua kali, request dikirim ulang) sama-sama lolos
pengecekan; yang kedua lalu ditolak index unik (`ux_users_email_lower`, `UNIQUE(provider, provider_user_id)`) dan menjadi
500. Data tetap aman (tidak pernah ada akun kembar), tetapi user melihat "Terjadi kesalahan" padahal akunnya terbuat.

**Perbaikan:** `common/persistence/AdvisoryLocks` (`pg_advisory_xact_lock`, lepas otomatis saat transaksi selesai).
- `AuthService.register` mengunci per email → request kedua menunggu, lalu mendapat 409 `EMAIL_ALREADY_USED`.
- `AccountLinkingService.signIn` mengunci per identitas (dan per email terverifikasi, kunci yang sama dengan daftar
  email) → request kedua menunggu, lalu langsung masuk ke akun yang baru dibuat.

Test (`AuthFlowIntegrationTest`, `SocialAuthIntegrationTest`) mengirim dua request serentak, 5 putaran. Sudah dibuktikan
gagal dengan 500 jika kunci dimatikan.

## 33m. Berita Portal memakai DTO, bukan entity (26 Oktober 2026)

**Aturan AGENTS.md 7.4:** jangan mengembalikan Entity langsung. Entity mengirim **semua kolom** tabel; kolom internal
ikut bocor tanpa disengaja (contoh nyata: `FormSubmission` dulu mengirim IP & User-Agent pengunjung, 33e) dan kolom baru
otomatis ikut keluar.

**Perbaikan:** `GET/POST /api/public/sites/{slug}/admin/news` mengembalikan `NewsResponse(id, title, summary, content,
imageUrl, publishedAt)` (persis field yang dipakai Portal), tanpa `organizationId`/`createdBy`/`createdAt`/`updatedAt`.
Isian berita juga divalidasi sesuai kolom `site_news`: judul maks 200, ringkasan dan alamat gambar maks 500 karakter
(dulu ditolak database menjadi 500). Pemeriksaan semua controller: tidak ada lagi endpoint yang mengembalikan entity.

## 33n. Ringkasan Portal dihitung di database (26 Oktober 2026)

`GET /api/public/sites/{slug}/admin/stats` dulu memuat **semua** isian formulir, berita, dan item modul (lengkap dan
diurutkan) ke memori hanya untuk `.size()`, setiap kali Portal dibuka atau berita/item ditambah. Sekarang memakai
`countBySiteId` / `countByOrganizationId` (Spring Data membuat `SELECT count(*)` dari nama method), jadi database hanya
mengirim angka. Test: `portalSummaryCountsSubmissionsNewsAndModuleItems`.

Catatan: `/render/{slug}` tetap memuat semua berita organisasi karena memang ditampilkan; jika berita sudah ribuan,
perlu halaman bertahap (pagination).

## 33o. CORS hanya untuk Portal Pengurus (26 Oktober 2026)

**Latar:** satu-satunya kode browser yang memanggil backend langsung adalah Portal Pengurus (`{hosting}/{slug}/admin`).
App Android dan server portal web bukan browser; formulir website lewat `/api/forms` Hosting (CORS-nya sendiri). Dulu
backend mengizinkan semua asal (`*`): aman selama login memakai header Authorization, tetapi menjadi celah jika suatu saat
login memakai cookie.

**Sekarang (`security/CorsOriginPolicy`):** header `Access-Control-Allow-Origin` hanya diberikan untuk
`SITES_HOSTING_URL` dan varian `www.`-nya, serta domain kustom berstatus `active` (`site_domains`). Asal lain, termasuk
`null` dari halaman website yang di-sandbox, tidak mendapat header (browser menolak membaca jawaban). Request tanpa
`Origin` (app Android, server) tidak terpengaruh. Test: `CorsIntegrationTest`.

## 33p. Portal Pengurus dipisah dari PublicSiteController (26 Oktober 2026)

`PublicSiteController` dulu 942 baris berisi 30 endpoint untuk lima urusan; lima masalah keamanan hari ini ada di sana.
Sekarang dipecah tanpa mengubah alamat endpoint (Portal, Hosting, dan app tidak perlu diubah):

| Class | Isi |
|---|---|
| `PublicSiteController` | Website publik: render untuk Hosting, resolve-domain, ask Caddy, aset/foto, koleksi publik, kiriman formulir, jalur lama `/sites/**` |
| `PortalAuthController` | Login Portal dan `auth/me` |
| `PortalContentController` | Ringkasan, data formulir, berita, koleksi modul, unggah foto |
| `PortalMemberController` | Anggota dan undangan; ubah peran & keluarkan anggota lewat `MemberService` (sama dengan app) |
| `PortalAccess` | Satu tempat: cari website dari slug + periksa token Portal & keanggotaan |

Perubahan perilaku yang disengaja (dikunci test `portalMemberChangesUseTheSameRulesAndActivityLogAsTheApp`):
- Pemilik terakhir tidak bisa diturunkan/dikeluarkan lewat Portal (`LAST_OWNER`); dulu bisa.
- Ubah peran/keluarkan anggota lewat Portal tercatat di log aktivitas.
- PUT anggota tanpa `role` tidak mengubah peran (dulu jatuh ke Editor); jabatan maks 60 karakter (dulu 500).
- `@CrossOrigin("*")` dihapus: dulu menambah izin `*` untuk request biasa ke endpoint website publik, melewati
  `CorsOriginPolicy` (33o). Test: `CorsIntegrationTest.publicSiteEndpointsDoNotGrantEveryOriginEither`.

## 33q. Fondasi: hero landing page bisa diubah dari dashboard (26 Oktober 2026)

Fondasi (Aris) sudah siap; tampilan (halaman dashboard + menyambungkan landing page) dikerjakan tim web.

| Bagian | Isi |
|---|---|
| Data | `V33__create_landing_hero.sql`: tabel `landing_hero` selalu satu baris (id = 1), nilai awal = teks hero sekarang |
| Backend | `portal/LandingHeroController` + `LandingHeroService`; gambar di `LANDING_IMAGE_DIR` (`hero.png`). Endpoint: `portal-web.md` bagian 5 |
| Web: data | `getLandingHero()` (publik, ada teks cadangan saat backend mati), `adminApi.landingHero / updateLandingHero / uploadHeroImage / deleteHeroImage`, tipe `LandingHero` & `LandingHeroRequest` |
| Web: aksi | Server Action `saveLandingHero` di `dashboard/actions.ts` (untuk `useActionState`, hasil `FormState.success` bila berhasil) |
| Web: gambar | Rute `/hero-image` meneruskan PNG dari backend; `heroImageSrc(hero)` di `lib/format.ts` memilih gambar unggahan atau bawaan |

Nama field form `saveLandingHero`: `headline`, `headlineHighlight`, `subheadline`, `primaryCtaLabel`,
`secondaryCtaLabel`, `secondaryCtaUrl`, `highlights` (satu poin per baris, maks 3), `imageAlt`, `image` (file,
opsional), `resetImage` (checkbox "kembali ke gambar bawaan"). Error per field ada di `FormState.fieldErrors[nama]`.

Contoh awal (diminta Aris): `dashboard/(panel)/landing/HeroForm.tsx` + menu "Konten Landing" di `SidebarNav`.

Tugas tim web:
1. Merapikan/merombak halaman `dashboard/(panel)/landing` (contoh awal di atas).
2. Landing page (`(site)/page.tsx`) membaca `getLandingHero()` menggantikan teks/gambar hero yang ditulis langsung.
   Gambar unggahan: `<Image src={heroImageSrc(hero)} unoptimized />` (sudah diperkecil backend).
3. Sticky note di atas gambar hanya pas untuk gambar bawaan; sembunyikan bila `hero.imageUpdatedAt` terisi.

Aturan yang dijaga fondasi: gambar PNG/JPG maks 2 MB (dicek juga di Server Action), diperkecil maks 1600 px tanpa
dipotong, ditulis ulang PNG (`SquareImages.shrink`); Server Action dinaikkan ke 3 MB di `next.config.ts` (bawaan
1 MB); link tombol kedua harus diawali `/`, `#`, atau `http(s)://` (mencegah `javascript:`).
Test: `PortalIntegrationTest.landingHeroEditedByAdmin`.

## 33r. Fondasi: template unggulan di landing page (26 Oktober 2026)

Admin memilih template dari galeri untuk dipajang di landing ("website seperti ini yang akan kamu dapatkan").
Hanya template galeri (tabel `templates`, tayang + provider aktif) yang bisa dipilih; website user tidak pernah ikut.

**Batas aman:** landing tidak memuat seluruh galeri. Admin menjelajah galeri per halaman ("wadah") lewat
`GET /api/templates?page=&size=` (size 1–50, ada `totalPages`, `q`, `category`), dan yang disimpan hanya daftar
pilihannya, maks 12 (`V34__create_landing_templates.sql`). Landing membaca maks 12 kartu, di-cache 5 menit di server
Next.js, jadi jumlah pengunjung tidak menambah beban database.

| Bagian | Isi |
|---|---|
| Backend | `portal/LandingTemplateController` + `LandingTemplateService`; query di `GalleryQueries.landing()` / `countVisible()` (aturan "tayang" tetap satu: `VISIBLE`) |
| Web: data | `getLandingTemplates()` (publik, kosong bila backend mati), `getTemplates({ q, category, sort, page, size })` untuk wadah, `adminApi.landingTemplates / updateLandingTemplates` |
| Web: aksi | Server Action `saveLandingTemplates(templateIds: string[])` (dipanggil dari komponen; hasil `FormState`) |
| Web: gambar | Rute `/template-thumbnail/[id]` meneruskan thumbnail dari backend; `templateThumbnailSrc(template)` di `lib/format.ts` |
| Contoh awal | `components/FeaturedTemplates.tsx` dipasang di landing antara section 3 dan 4. Sengaja polos; tim web bebas merombak |

Contoh awal dashboard: `dashboard/(panel)/landing/FeaturedPicker.tsx` (daftar dipajang + urutkan + wadah galeri
16 per halaman dengan pencarian; pilihan belum tersimpan tetap ada saat pindah wadah).

Tugas tim web: merapikan halaman pemilih dan section landing.
Tombol preview: pakai `previewUrl` di setiap kartu (lihat 33s).
Test: `PortalIntegrationTest.landingTemplatesPickedByAdmin`, unit test `SquareImagesTest`.

## 33s. Fondasi: preview template untuk pengunjung (27 Oktober 2026)

Pengunjung landing bisa membuka template galeri seperti website jadi, dengan data contoh, tanpa login.
Tahap 1: tampilan website (`/demo/{id}/`). Tahap 2: Portal Pengurus demo (`/demo/{id}/admin`), dibuka dari link
"Masuk pengurus" template atau langsung.

| Bagian | Isi |
|---|---|
| Backend | `gallery/TemplatePreviewController` + `TemplatePreviewService`: `GET /api/public/templates/{id}/preview` (data contoh) dan `GET /api/public/templates/{id}/files/**` (satu file dari `package.zip`). 404 jika template tidak tayang |
| Data contoh | Dibuat dari modul `data-ws-*` di semua halaman paket (`PublicSiteController.templateModules`): 3 item per modul, 3 berita, profil "Organisasi Contoh" (email `example.com`). Field gambar sengaja kosong agar foto contoh template dipakai |
| Hosting | `/demo/{id}/` (`src/app/demo/**`) menyajikan file paket + runtime modul yang sama dengan website terbit. Form tidak dikirim (`window.orgspace.data.preview = true`) |
| Web | `GalleryTemplate.previewUrl` (juga di `GET /api/templates` dan landing) = `{SITES_HOSTING_URL}/demo/{id}/` |

**Keamanan (kenapa template tidak bisa mencuri token):**
- Halaman dan file preview selalu memakai header `Content-Security-Policy: sandbox` tanpa `allow-same-origin`. Browser
  menjalankan JavaScript template sebagai origin anonim, jadi template tidak bisa membaca `localStorage` Hosting (token
  Portal Pengurus `orgspace_site_token_*`), cookie, atau website user lain.
- Dashboard OrgSpace-Website ada di origin lain dan tokennya di cookie httpOnly, jadi tidak terjangkau sama sekali.
- Data contoh dibuat dari nol; tidak ada data organisasi, anggota, atau website user yang dibaca.
- Path file dicari sebagai nama entri ZIP (bukan path disk), id wajib UUID di Hosting; `..` ditolak.
- Preview diberi `X-Robots-Tag: noindex`.

**Tahap 2: Portal Pengurus demo**

| Bagian | Isi |
|---|---|
| Komponen | Portal Pengurus dipindah ke `src/components/PortalPengurus.tsx` (props `slug`, `siteHref`, `api`, `demo?`). `/{slug}/admin` memberi `api` = backend; `/demo/{id}/admin` memberi `api` palsu, jadi tampilan demo selalu sama dengan Portal asli |
| Data | `src/lib/demo-portal.ts` `createDemoApi(sample)`: berita, modul, kotak masuk form, pengurus, kode undangan, foto (alamat `blob:`), semuanya di memori tab. Muat ulang = kembali ke data contoh |
| Login demo | `demo@orgspace.app` / `demo1234` (`DEMO_LOGIN`), ditampilkan di layar login + tombol "Isi akun demo". Tidak ada di database dan tidak pernah dikirim ke backend |
| Batas | Perubahan di Portal demo tidak muncul di halaman preview website (preview dirender server dari data contoh backend) |

Keamanan tahap 2: Portal demo tidak memanggil backend sama sekali setelah halaman dimuat (dicek di browser: 0 request ke
backend), tokennya hanya teks `"demo"` di state React, dan `localStorage` tidak disentuh, jadi sesi pengurus asli di
origin Hosting tidak tertimpa. Test: `npm test` di OrgSpace-Hosting (`src/lib/demo-portal.test.mts`).

Contoh awal (permintaan Aris): tombol "Lihat preview" di kartu landing (`FeaturedTemplates.tsx`) membuka
`template.previewUrl` di tab baru (`target="_blank" rel="noopener noreferrer"`). Tugas tim web: merapikan tombol itu
dan menambahkannya di pemilih dashboard bila perlu. Boleh juga di `<iframe>`: header sandbox tetap berlaku
di dalam iframe, tapi jangan menambah `allow-same-origin` jika memberi atribut `sandbox` sendiri.
Test: `TemplatePackageIntegrationTest.guestPreviewsTemplateFilesWithSampleDataOnly`, `previewSampleItemsFollowFieldTypes`.

## 33t. Fondasi: info terbaru OrgSpace di landing page (27 Oktober 2026)

Tim internal menulis info terbaru (fitur baru, optimasi, desain ulang, lainnya) dari dashboard. Landing menampilkan
3 info tayang terbaru sebagai kartu ringkas. Tombol "Lihat detail" membuka `/info/{id}` di tab baru, berisi isi lengkap.
Tanpa info tayang, section menulis "Belum ada informasi terbaru."

| Bagian | Isi |
|---|---|
| Data | `V35__create_portal_updates.sql`: `category`, `title`, `summary` (kartu), `content` (Markdown, detail), `status` draft/published, gambar (`image_updated_at` + `image_alt`), `published_at` (tanggal tayang pertama, tetap saat disunting) |
| Backend | `portal/PortalUpdateController` + `PortalUpdateService`. Publik hanya melihat yang tayang; daftar tanpa `content` agar landing ringan. Gambar ditulis ulang PNG maks 1600 px (`SquareImages`, sama dengan hero) di `{app.landing.image-dir}/updates/{id}.png` |
| Web: data | `getLatestUpdates(limit)`, `getUpdate(id)`, `getUpdateImage(id)` di `lib/api/public.ts`; `adminApi.updates / update / createUpdate / saveUpdate / deleteUpdate / uploadUpdateImage / deleteUpdateImage`; type `PortalUpdate`, `PortalUpdateRequest` |
| Web: aksi | `saveUpdate(id \| null, state, form)` (simpan + gambar, lalu ke daftar), `setUpdatePublished(id, published)` (`PUT /admin/updates/{id}/published`), `deleteUpdate(id)` |
| Web: gambar | Rute `/update-image/[id]?v=`; `updateImageSrc(update)`, `UPDATE_CATEGORY_LABEL`, `formatDate` di `lib/format.ts` |
| Contoh awal | `components/LatestUpdates.tsx` (landing, setelah template unggulan), `(site)/info/[id]/page.tsx` (detail), `dashboard/(panel)/info/**` (daftar dengan tombol Sembunyikan/Tampilkan, Ubah & Hapus per baris, tulis, ubah; status draft tampil sebagai "Disembunyikan") + menu "Info Terbaru". Hapus lewat `DeleteUpdateButton` selalu minta konfirmasi karena permanen |

Keamanan: isi Markdown dirender `components/Markdown.tsx` (HTML mentah tidak dirender, jadi `<script>` tidak jalan;
dicek), draft tidak bisa dibuka publik (detail & gambar 404), gambar ditulis ulang PNG (isi tersembunyi terbuang), dan
semua endpoint tulis di `/api/admin/**` (AdminGuard).

Sekalian diperbaiki (berlaku semua endpoint): id path yang bukan UUID dulu 500 `INTERNAL_ERROR` + stack trace di log,
sekarang 400 `VALIDATION_ERROR` (`GlobalExceptionHandler.handleTypeMismatch`).

**Lama tampil** (`V36__portal_updates_display_days.sql`): admin mengisi jumlah hari (1–3650, kosong = tanpa batas),
dihitung sejak pertama tayang. Lewat masanya, info otomatis tidak terlihat di publik (landing, detail, gambar: 404),
tapi **tetap ada di dashboard** dengan label "Berakhir" dan bisa diperpanjang (ubah jumlah hari) atau dihapus manual.
Tidak ada job terjadwal: aturan dicek di setiap query publik (`VISIBLE` di `PortalUpdateService`), jadi tepat waktu
tanpa menunggu job jalan. Backend mengirim `expiresAt` dan `expired` (dihitung jam server).

Tugas tim web: merapikan tiga tampilan contoh awal di atas.
Test: `PortalIntegrationTest.portalUpdatesWrittenByAdminAndShownWhenPublished`, `portalUpdateHiddenFromPublicAfterDisplayDays`.

## 33u. Perbaikan Upload provider: modul dinamis, pengecekan terputus, lag di Info (27 Oktober 2026)

Ditemukan saat menguji `template-sinergi` (template dinamis) dari HP lewat Upload → Tandai → Coba → Kirim.

| Masalah | Perbaikan |
|---|---|
| Provider bisa menandai elemen modul dinamis (`data-ws-org`, `data-ws-stat`, `data-ws-field` di kartu). Runtime Hosting menimpa isinya saat website tayang, jadi editan pengguna hilang diam-diam | `TemplateNumbering.dynamic` + `MarkingValidator.validateDynamic`, dicek saat Simpan Tandai dan Kirim. Ditolak: elemen yang diisi otomatis, Link/Tombol di `data-ws-link`/`data-ws-auth`, Teks/Paragraf/Tombol yang membungkus modul. Tetap boleh: label form, teks `data-ws-empty`, teks statis di kartu |
| Server mati saat pengecekan upload/Kirim: template macet di "Sedang dicek" selamanya (memakan kuota draft, tidak bisa dihapus) | `upload/InterruptedCheckRecovery`: saat server siap, pengecekan yang dimulai sebelum server menyala ditutup sebagai gagal karena server (upload: gagal cek; Kirim: kembali ke draft). Contoh dari seeder dev tidak tersentuh |
| Mengetik di langkah Info terasa lambat (diukur: ±350 ms per frame, 100% patah-patah) | WebView tersembunyi untuk thumbnail digambar CPU di thread utama dan tidak ditutup, sehingga animasi template terus menggambar ulang. `ThumbnailCapture` kini menutupnya setelah memotret (dan saat pilih section dibatalkan). Hasil: diam 0 frame, mengetik ±12 ms per frame |

Di HP (aturan sama dengan server, agar provider tahu sebelum Simpan ditolak):
- `assets/upload/mark.js`: `describe` mengirim `dynamicFilled`, `dynamicLink`, `wrapsModule`; saran "Tandai semua" dan
  banner "mirip isian… Hubungkan" tidak lagi mengusulkan elemen dinamis atau elemen yang membungkus modul (sebelumnya
  "Tandai semua" mengusulkan `<p>Email <a data-ws-org="email">` di footer, lalu Simpan ditolak).
- `MarkElementSheet.dynamicProblem`: peringatan di lembar Tandai + tombol Simpan nonaktif.
- Coba tidak menjalankan runtime modul (keputusan Aris): kartu/angka tampil sebagai contoh statis. Keterangan teks
  untuk itu sempat dibuat lalu dihapus (keputusan Aris, 28 Oktober 2026: tombol sudah cukup jelas, layar tetap lega).

Coba: isian paling bawah di form tidak bisa digulir sampai terlihat (terpotong), karena sheet form setinggi layar dan
digeser ke bawah oleh `expandedOffset`. `UploadTryFragment.fitFormToVisibleSheet` menambah ruang bawah form sebesar
bagian sheet yang tersembunyi, dihitung ulang setiap sheet berhenti / layout berubah, jadi berlaku untuk template
dengan isian berapa pun.

Coba: tombol "Uji isi panjang" dihapus (keputusan Aris, 28 Oktober 2026: tidak terlalu dibutuhkan; cukup tampilan
asli). "Isi asli" tetap ada untuk mengembalikan pratinjau setelah form diisi. Rancangan `alur-fitur-upload.md` bagian 8
masih menyebut fitur ini sebagai V1+.

Template yang sudah tayang tidak dicek ulang dengan aturan baru.
Test: `MarkingValidatorDynamicTest`, `UploadIntegrationTest.checksInterruptedByServerRestartAreClosedOnStartup`.

## 33v. Perbaikan terbit website dari template (28 Oktober 2026)

Ditemukan saat menguji alur pembuat website di HP (galeri → editor template → Publish Langsung) dengan template dinamis.

| Masalah | Perbaikan |
|---|---|
| HTML website terbit diformat ulang (pretty print jsoup): elemen yang ditulis rapat (`</div><div>`) dipisah baris baru. Pada elemen `inline-block` celah itu bisa menggeser tata letak, jadi website beda dengan pratinjau editor | `SiteBuildService.processHtmlFiles`: `prettyPrint(false)`, sama dengan penomoran (`TemplateNumbering`) dan export ZIP di HP (`ProjectExporter`). Dicek: rilis kini identik strukturnya dengan paket (348 baris, tag rapat sama) |
| Formulir cadangan `data-ws-form` (tanpa `<form>`) menempel nama organisasi mentah ke HTML | Nama di-escape (`Entities.escape`). Dampak sebelumnya kecil karena halaman ter-sandbox |

Sudah benar (diuji): isian pengguna masuk, semua atribut `data-ws-*` tetap ada, penanda editor (`data-key`,
`data-tpl-id`, `data-edit`) terhapus, profil organisasi diisi runtime Hosting, halaman ber-header sandbox. Panel form
editor template tidak terkena masalah isian terakhir terpotong seperti di Coba.
Test: `SitePublishIntegrationTest.publishWebsiteAndAccessLocallyWithDynamicModules` (tag rapat tetap rapat).

## 33w. Perbaikan domain kustom: www, cek berkala, cache Hosting (28 Oktober 2026)

| Masalah | Perbaikan |
|---|---|
| `www.osis.id` dialihkan ke portal OrgSpace (tanpa HTTPS) jika yang didaftarkan `osis.id`, dan sebaliknya | `SiteDomainRepository.findActiveForHost`: domain utama dan `www.`-nya satu website, dipakai resolve-domain, Caddy ask, dan CORS. Instruksi DNS menambah record pasangan berlabel "Opsional" |
| Domain aktif tidak pernah dicek ulang: domain yang kedaluwarsa lalu dibeli orang lain tetap terkunci di website lama | `SiteDomainMonitor` (tiap 6 jam, tidak jalan di dev karena domain dev aktif lewat bypass) → `SiteDomainService.recheck`: TXT hilang → peringatan + tanggal batas; hilang ≥ 7 hari (`RELEASE_AFTER`) → domain dilepas (kembali pending) |
| Status "Aktif" hanya berdasarkan TXT, walau A/CNAME belum mengarah ke OrgSpace | Saat verifikasi dan cek berkala, `pointingProblem` membandingkan IP domain dengan `SITES_PUBLIC_IP` / IP `SITES_CUSTOM_TARGET`; jika belum cocok, domain tetap aktif dengan peringatan `lastError` |
| Hosting menanyai backend untuk setiap file (css, js, gambar) di domain kustom | Cache 60 detik di `OrgSpace-Hosting/src/middleware.ts` (maks 1000 host; error backend tidak disimpan). Titik di akhir host (`osis.id.`) juga dikenali |

Android (`CustomDomainDialog`): peringatan `lastError` kini juga tampil saat domain aktif (`text_active_warning`), dan
record A/CNAME kedua tampil terpisah sebagai opsional (`text_optional_record`), tidak lagi menimpa record wajib.
DNS dibaca lewat `site/DnsLookup` (mudah dipalsukan di test).
Test: `SiteDomainServiceTest` (11, termasuk peringatan arah DNS dan pelepasan setelah 7 hari),
`SitePublishIntegrationTest` (www + Caddy ask).

## 33x. Kode undangan organisasi: sekali pakai, berlaku 1 jam (28 Oktober 2026)

Keputusan Aris: kode untuk bergabung ke organisasi hanya untuk **satu orang** dan **kedaluwarsa 1 jam** (sebelumnya
F2: beberapa orang selama 7 hari). Alasannya: kode yang tersebar (mis. undangan Admin di grup) tidak bisa dipakai
orang lain.

| Bagian | Isi |
|---|---|
| Data | `V37__invitation_single_use.sql`: `used_at`, `used_by` di `organization_invitations` |
| Backend | `OrganizationInvitation.isUsable` menolak kode terpakai; `InvitationService.accept` mengunci kode (`lockByCodeHash`, `PESSIMISTIC_WRITE`) agar dua orang bersamaan tidak sama-sama masuk, lalu `markUsed`. Anggota yang memasukkan kode baru ditolak `ALREADY_MEMBER` tanpa menghabiskan kodenya. Daftar undangan aktif tidak lagi menampilkan kode terpakai |
| Konfigurasi | `ORG_INVITE_TTL_MINUTES` (bawaan 60), menggantikan `ORG_INVITE_TTL_DAYS` |
| Tampilan | App (`InviteSheet`, daftar undangan) dan Portal Pengurus menampilkan jam kedaluwarsa + "hanya untuk satu orang" |

Diuji di HP (28 Okt): buat organisasi, undang (kode berlaku tepat 1 jam), akun lain bergabung, akun ketiga dengan kode
yang sama ditolak; ruang pribadi (kedua ditolak, tidak bisa mengundang); profil (WA/Instagram dirapikan otomatis) dan
logo dari Photo Picker. Uji keamanan API: peran (editor tidak bisa ubah profil/undang/naik peran/hapus), orang luar
`NOT_ORG_MEMBER`, kode dicabut/salah/dipakai dijawab sama, tebak kode dibatasi (429), Pemilik terakhir tidak bisa
keluar, logo SVG/berkedok/terlalu besar ditolak, input media sosial berbahaya ditolak.
Test: `OrganizationIntegrationTest` (termasuk `invitationCodeExpiresAfterOneHour`), `SitePublishIntegrationTest`.

## 33y. Susunan deploy: Website + Hosting di Vercel, backend + database di VPS (28 Oktober 2026)

Keputusan Aris: OrgSpace-Website dan OrgSpace-Hosting menjadi dua project Vercel dari repo yang sama (Root Directory
berbeda), VPS hanya backend + PostgreSQL + Caddy untuk `api.orgspace.app`. Panduan langkah demi langkah:
`docs/deploy/Panduan-Hosting-OrgSpace.docx` (dibuat ulang; versi lama yang menaruh Hosting di VPS ada di riwayat git).

| Perubahan | Alasan |
|---|---|
| `site/VercelDomainClient`: saat domain organisasi aktif, backend mendaftarkannya (dan pasangan `www`) ke project Vercel Hosting lewat API; dilepas saat domain dihapus atau dilepas otomatis | Vercel hanya melayani domain yang terdaftar di project-nya. Satu token (`VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID`) untuk semua domain; kosong = dilewati. Gagal mendaftar = verifikasi dibatalkan (`DOMAIN_PROVIDER_FAILED`); permintaan bukti tambahan Vercel (`TXT _vercel`) diteruskan ke app lewat `lastError` |
| `site/VisitorIp` + Hosting `/api/forms`: Hosting mengirim IP asli pengunjung di `X-OrgSpace-Visitor-IP` beserta `X-OrgSpace-Hosting-Key` (`HOSTING_SHARED_KEY`) | Dari Vercel semua request formulir ber-IP Vercel, sehingga pembatas formulir menganggap semua pengunjung satu orang. Header hanya dipercaya jika kuncinya cocok |
| `docs/deploy/Caddyfile` khusus API (tanpa on-demand TLS), `uji-caddy-lokal.sh` dan `panduan-caddy.md` disesuaikan | Website dan domain organisasi kini diurus Vercel |
| Instruksi DNS domain organisasi | Isi `SITES_PUBLIC_IP` / `SITES_CUSTOM_TARGET` dengan nilai Vercel (`76.76.21.21`, `cname.vercel-dns.com`) |

Test: `VercelDomainClientTest` (server Vercel palsu), `SiteDomainServiceTest` (daftar/lepas di Vercel, gagal Vercel),
`ForwardedClientIpIntegrationTest.hostingOnVercelSendsTheVisitorIpWithTheSharedKey`.

## 33z. Akses Portal Pengurus per peran organisasi (28 Oktober 2026)

**Masalah:** Portal Pengurus (`{hosting}/{slug}/admin`) hanya menerima email + password akun OrgSpace. Pemilik yang
daftar lewat Google/GitHub (tanpa password) tidak bisa masuk ke Portal websitenya sendiri, dan pengurus lain harus
diundang dulu sebagai anggota.

**Keputusan Aris:** setiap organisasi punya **tiga kredensial Portal**: Pemilik (wajib), Admin, dan Editor (opsional),
masing-masing satu username + password. Kredensial berlaku di Portal **semua website organisasi itu**, berapa pun
jumlah admin/editornya. Hanya Pemilik organisasi yang mengaturnya, di app: Kelola organisasi → **Akses Portal website**.
Login Portal dengan akun OrgSpace, tab "Pengurus & Hak Akses", dan kode undangan dari Portal **dihapus**.

| Aturan | Cara kerja |
|---|---|
| Username = "kartu nama" peran | Username unik antarperan dalam satu organisasi (huruf kecil). Login mencari peran dari username, lalu password hanya dicocokkan dengan hash peran itu: username Editor + password Admin ditolak walau password Admin benar |
| Hanya organisasi pemilik website | Kredensial organisasi lain dan email/password akun OrgSpace selalu ditolak (`INVALID_CREDENTIALS`, "Username atau password salah.") |
| Belum ada kredensial sama sekali | `409 PORTAL_CREDENTIALS_NOT_SET`: "Password Portal belum diatur. Atur dulu di app ..." |
| Ganti password | Versi kredensial naik; token Portal membawa `ver`, dicek di setiap request, jadi semua sesi peran itu langsung keluar. Password tidak bisa dilihat ulang (hanya hash BCrypt) |
| Undangan organisasi di app | Mengundang sebagai Admin/Editor ditolak `409 PORTAL_CREDENTIAL_REQUIRED` sampai kredensial peran itu diatur |
| Dialog Terbitkan | Pengingat saja (tidak memblokir) untuk mengatur akses Portal |
| Hak per peran di Portal | Sama dengan app (`OrgAction`): Kotak Masuk Form hanya Pemilik/Admin; berita dan modul semua peran |
| Batas tebakan | `AttemptLimiter.checkPortalLogin`: per IP (sama dengan login app) + per username di satu organisasi |

| Bagian | File |
|---|---|
| Data | `V38__create_portal_credentials.sql` (`portal_credentials`: PK organisasi + peran, username unik per organisasi, `version`) |
| Backend | `organization/PortalCredentialService` (atur, cek login, versi), endpoint `GET/PUT /api/organizations/{id}/portal-credentials[/{role}]` (Pemilik, `OrgAction.MANAGE_PORTAL_CREDENTIALS`), `site/PortalAuthController` (`{username, password}`), `site/PortalAccess.requireSession` (peran dari token), `JwtService.createSiteToken(siteId, role, version)`. `PortalMemberController` dihapus. Berita/foto dari Portal disimpan tanpa `created_by` (kredensial bersama tidak menunjuk satu orang) |
| Android | `ui/organization/PortalAccessFragment` + `PortalAccessViewModel` + `PortalCredentialRules`, `dialog_portal_credential.xml`, menu di `OrganizationFragment` (hanya Pemilik), pengingat di `dialog_export.xml`, riwayat aktivitas `portal_credential.saved` |
| Hosting | `PortalPengurus.tsx`: form username, tanpa tab Pengurus; demo `/demo/{id}/admin` memakai username `demo` / `demo1234` |
| Docs web | Panduan Modul Dinamis (`docs-data.ts`, `contoh-modul-orgspace/docs/01-panduan-modul-dinamis.md`, ZIP dibuat ulang) |

**Serah terima (keputusan Aris, 28 Okt):** saat kepemilikan diserahkan, kredensial Portal **Pemilik dihapus**
(`MemberService.transferOwnership` → `PortalCredentialService.removeOwnerAfterHandover`), sehingga semua sesi Pemilik
lama di Portal langsung keluar dan Pemilik baru wajib membuat username & password sendiri. Admin/Editor tetap berlaku,
tapi `GET .../portal-credentials` mengirim `changeRecommended = true` jika diatur sebelum serah terima terakhir
(dibandingkan dengan `activity_logs` `org.ownership_transferred`); app menampilkannya berwarna peringatan "ganti password".
Dialog konfirmasi serah terima menyebut hal ini. Urutan pergantian pengurus yang disarankan: atur akses Admin/Editor →
undang pengurus baru (ketua baru sebagai Admin) → serah terima → ketua baru mengeluarkan anggota lama → ketua baru
membuat akses Pemilik dan mengganti password Admin/Editor.

Trade-off yang diterima Aris: satu password dipakai bersama per peran, jadi riwayat Portal tidak tahu *siapa* yang
mengubah, dan mencabut satu orang berarti mengganti password peran itu (semua pemegangnya keluar).

Ikut diperbaiki: error dari sheet **Undang anggota** dulu dibaca `MembersFragment` lebih dulu dan tampil di belakang sheet
(tidak terlihat); sekarang tampil di sheet.

Diuji di HP (28 Okt, organisasi Pramuka): undang Editor sebelum akses diatur → pesan "Atur dulu ..."; atur Pemilik
(validasi password pendek tampil di dialog) dan Editor dari app; login Portal lewat API dev: username Editor + password
Pemilik, email akun OrgSpace, password salah, dan username organisasi lain ditolak dengan pesan yang sama; Editor dan
Pemilik (username huruf besar) masuk dengan perannya; website Pramuka lain menerima kredensial yang sama; website
organisasi lain menjawab "Password Portal belum diatur". Di Chrome HP: form login berisi Username; tiga percobaan salah
ditolak dengan "Username atau password salah."; Pemilik melihat kartu "Masuk sebagai Owner" dan tab Kotak Masuk Form,
Editor tidak; tidak ada tab Pengurus; sesi bertahan setelah reload tanpa kedip; setelah password Editor diganti di app,
sesi Editor di Chrome langsung kembali ke form login dan password lama ditolak.

Test: `OrganizationIntegrationTest.portalCredentialsAreOwnerOnlyAndGateInvitations`, `...handoverRemovesTheOwnerPortalCredentialAndFlagsTheOthers`,
`SitePublishIntegrationTest.handoverSignsTheOldOwnerOutOfThePortal`,
`SitePublishIntegrationTest` (`portalOnlyAcceptsTheCredentialOfTheRoleNamedByTheUsername`,
`changingARolePasswordSignsOutOnlyThatRole`, `portalLoginIsLimitedPerUsername`, `formSubmissionsAreOnlyForOwnerAndAdmin...`),
`JwtServiceTest`, Android `PortalCredentialRulesTest`, Hosting `demo-portal.test.mts`.

## 33aa. Pusat dokumentasi lengkap (28 Oktober 2026)

Permintaan Aris: dokumentasi di OrgSpace-Website diperbarui menyeluruh, terutama untuk calon kreator template (cara
menjadi provider, aturan, atribut & modul, contoh unduhan). Keputusan Aris: isi disimpan lewat **migrasi DB + cadangan**.

| Bagian | Isi |
|---|---|
| `V39__dokumentasi_lengkap_oktober.sql` | 18 artikel (upsert per slug, admin tetap bisa mengedit dari dashboard): Memulai (2), Ruang kerja & anggota (ruang kerja & peran, **akses Portal Pengurus**, **pergantian pengurus**), Membuat website (editor, **kelola website**), Menerbitkan website (publish/ZIP, **Portal Pengurus**, **domain sendiri**), Penyedia template (**menjadi penyedia**, **contoh & paket unduhan**, requirement + daftar lengkap kode `CheckRule`, modul dinamis, fitur kustom, **menandai bagian**), Tanya jawab (**tanya jawab umum**, kritik & saran) |
| `OrgSpace-Website/src/lib/docs-data.ts` | Cadangan dengan isi yang sama (saat backend tidak bisa dihubungi) |
| Paket `contoh-modul-orgspace/` | `docs/02-requirement-dan-aturan.md` dan `docs/03-menandai-bagian.md` menggantikan `02-aturan-wajib-template.md` dan `03-requirement-dan-tools.md`; `01` ditambah aturan Tandai untuk modul; `AGENTS.md`/`BACA-SAYA.md` disesuaikan; ZIP dibuat ulang |

Fakta yang dikoreksi dari dokumentasi lama: kode undangan 1 jam & sekali pakai (bukan 7 hari), menu undang di Kelola
organisasi (bukan Profil), `eval()` hanya peringatan, `onclick`/`javascript:` dihapus saat terbit (bukan ditolak saat
upload), encoding non-UTF-8 hanya peringatan, alamat publish bukan `localhost:8080/sites/...`, bagian Kelola website yang
masih "segera hadir" ditandai jujur. Semua tautan antar-artikel dicek (tidak ada yang rusak).
Test: `PortalIntegrationTest` (skema v39; tes kategori kosong kini memakai `akun` karena `terbit` sudah berisi).

## 33ab. Tampilan Portal Pengurus lewat `portal.json` (28 Oktober 2026)

Keputusan Aris: provider (kreator template) boleh mengatur **tampilan** Portal Pengurus, bukan fiturnya, lewat file
`portal.json` opsional di folder paling luar ZIP template (opsi "skema deklaratif"; opsi plugin iframe dan edit langsung
di halaman tidak dipilih untuk versi awal). Portal tanpa file ini juga berubah: setiap modul jadi menu sendiri.

| Bagian | Cara kerja |
|---|---|
| Validasi | `site/PortalConfig.java`: satu pembaca untuk dua tempat. Cek upload memakai daftar error-nya (`upload/check/PortalRules`, kode baru `PORTAL_CONFIG_INVALID`, maks. 10 pesan). Render memakai hasil bersihnya (hanya bagian valid). Kunci asing ditolak agar salah ketik ketahuan; nama modul/field harus ada di HTML (`PublicSiteController.templateModules`); warna hex wajib kontras ≥ 3:1 dengan putih; gambar header harus ada di ZIP |
| Data ke Hosting | Field baru `portal` di `SiteRenderResponse` (`GET /api/public/sites/render/{slug}`, dibaca dari folder rilis) dan `TemplatePreviewResponse` (preview galeri, dibaca dari paket) |
| Portal | `OrgSpace-Hosting/src/components/PortalPengurus.tsx` + `src/lib/portal-config.ts` (logika murni + test). Navigasi tab atas diganti **sidebar**; menu "Modul Kustom" dihapus, setiap modul jadi menu sendiri. Data modul yang sudah tidak ada di template masuk grup "Data tidak dipakai template" (hanya ubah/hapus) |
| Pilihan provider | `theme` (primary, accent, radius), `layout.sidebar` (kiri/kanan, lebar, bisa digeser), `layout.header` (minimal/banner + gambar, judul, subjudul), `nav` (urutan, grup, label, 31 ikon), `modules` (label, deskripsi, tampilan kartu/tabel, field judul/subjudul/gambar, label & bantuan field, grup field), `mobile` (drawer/menu bawah, maks. 4 menu) |
| Dikunci OrgSpace | Login, akun & peran, tombol keluar, Lihat Website, mode gelap, warna error/sukses, Kotak Masuk tetap hanya Pemilik/Admin. Tidak ada HTML/CSS/JS provider di Portal |
| Mode gelap | Warna provider dicampur putih agar terbaca di latar gelap. Campuran dihitung di JavaScript (`mix` di `portal-config.ts`) menjadi hex biasa, bukan CSS `color-mix()` yang belum ada di Chrome < 111 |
| Batas ukuran | `portal.json` maksimal 64 KB (`PortalConfig.MAX_SIZE`): ditolak saat upload, diabaikan saat render/preview, agar file besar tidak di-parse ulang di setiap render |
| Dokumentasi | Artikel `tampilan-portal-pengurus` (`V40__dokumentasi_tampilan_portal.sql`, cadangan di `docs-data.ts`), paket `contoh-modul-orgspace/docs/05-tampilan-portal.md` (ZIP dibuat ulang), contoh nyata `OrgSpace-Templates/pramuka-tunas-rimba/portal.json` |

Dihapus dari Portal: isian "nama modul baru" dan tombol "+ Tambah Field". Data yang tidak ada di template tidak tampil di
website, jadi keduanya hanya membuat data yatim.

Uji (28 Oktober 2026): ZIP Pramuka + `portal.json` diupload sebagai `demo-provider` lewat API → lolos tanpa error/peringatan;
versi dengan warna terlalu terang, kunci `posisi`, dan modul `kalender` → ditolak dengan 3 pesan jelas. Template dikirim,
tayang, diterbitkan ke `tunas-rimba-portal` (akun `dummy1`, kredensial Portal `pemilik.rimba`), diisi lewat API Portal,
lalu Portal dicek di Firefox headless (desktop terang/gelap, HP menu bawah + drawer) dan Portal demo tanpa `portal.json`.
Test: `PortalConfigTest`, ZIP uji `PORTAL_CONFIG_INVALID`, `npm test` Hosting (`portal-config.test.mts`).

## 33ac. Foto sampul profil (21 Desember 2026)

Permintaan Aris: banner biru di kartu paling atas tab Profil bisa diganti foto, seperti foto sampul LinkedIn. Berlaku di
kedua mode (Profil pembuat website & Profil kreator template), karena sampul milik akun, bukan milik mode.

| Bagian | Cara kerja |
|---|---|
| Database | `V41__add_user_cover.sql`: kolom `users.cover_url` (null = banner biru bawaan) |
| Simpan file | `AvatarStorage.saveCover`: dipotong **3:1** di tengah, lebar maks **1500 px**, ditulis ulang PNG (`SquareImages.cropAndShrink`; `squareAndShrink` kini memanggilnya dengan rasio 1). File `<userId>-cover.png` di folder foto profil yang sama, batas ukuran sama (`USER_AVATAR_MAX_KB`) |
| Endpoint | `POST /api/users/me/cover` (multipart `file`) dan `DELETE /api/users/me/cover` → `UserResponse`; `GET /api/users/{id}/cover` publik (seperti foto profil). Error `COVER_INVALID` jika bukan PNG/JPG atau terlalu besar |
| Respons | `coverUrl` baru di `UserResponse` dan `ProviderProfileResponse`, berisi `?v=<waktu>` agar cache HP tidak menampilkan sampul lama |
| Android: edit | Bagian bersama `view_avatar_edit.xml` (Edit profil kedua mode) kini berisi pratinjau sampul + **Ganti sampul / Hapus sampul** di atas foto profil. Foto dipilih lewat Photo Picker, dipotong 3:1 di HP (`ImageProcessor.coverJpeg`, JPEG karena foto PNG selebar itu bisa melewati batas 1 MB), lalu langsung diunggah (`AvatarEditViewModel.uploadCover`) |
| Android: tampil | Kartu profil (`fragment_creator_profile.xml`, `fragment_provider_profile.xml`): banner diganti `ImageView` `cover` yang latarnya tetap gradasi biru; foto sampul dimuat `ThumbnailLoader` di atasnya. Tanpa sampul, gambar kosong sehingga banner biru terlihat |

Test: `OnboardingIntegrationTest.coverCanBeUploadedServedPubliclyAndRemoved` (unggah 2400×1600 → disajikan 1500×500,
SVG ditolak `COVER_INVALID`, hapus → 404). `PortalIntegrationTest` kini mengharapkan `schemaVersion` 42.

### Deskripsi akun & tombol Simpan di Edit profil (21 Desember 2026)

| Bagian | Cara kerja |
|---|---|
| Database | `V42__add_user_bio.sql`: kolom `users.bio` (maks 300, null = belum diisi). Terpisah dari `provider_profiles.bio` (bio kreator template di Profil kreator) |
| Endpoint | `PATCH /api/users/me` menerima `bio` opsional: **null = tidak diubah** (klien lama hanya mengirim nama), string kosong = dihapus, > 300 karakter = `VALIDATION_ERROR`. `bio` ikut di `UserResponse` |
| Android | `UpdateMeRequestDto(displayName, bio)` menggantikan pemakaian `CreatorOnboardingRequestDto` untuk PATCH; `UserRepository.updateProfile`; validasi `OnboardingFormValidator.validateCreatorProfile`. Kartu Profil pembuat website menampilkan deskripsi di bawah email (disembunyikan jika kosong) |
| Tombol Simpan | `fragment_creator_profile_edit.xml` dulu tidak bisa di-scroll; setelah bagian sampul ditambah, tombol Simpan terdorong ke bawah tombol navigasi HP. Kini isi form ada di `ScrollView` dan Simpan menempel di bawah layar (pola yang sama dengan `fragment_provider_form.xml`). Judul layar menjadi "Edit profil" |

Test: `GalleryIntegrationTest` (isi, tidak dikirim → tetap, kosong → hapus, 301 karakter ditolak),
`OnboardingFormValidatorTest.creatorProfileDescriptionIsOptionalUpTo300Characters`.

## 33ad. Rapikan tab Website, Pengaturan, dan ikon Pesan (21 Desember 2026)

Permintaan Aris (hanya tampilan & letak menu; perilaku halaman kelola website tidak berubah):

| Perubahan | Isi | File utama |
|---|---|---|
| Opsi **Duplikat** dihapus | Menu ⋮ kartu website dan halaman kelola tidak lagi menawarkan Duplikat. Endpoint backend `POST .../duplicate` dan riwayat `website_duplicated` tetap ada (data lama tetap terbaca). | `WebsitesFragment`, `menu_website_manage.xml`, `WebsiteRepository`, `WebsiteApi` |
| **Tab Website bergaya "Desainmu" Canva** | Kepala halaman: judul besar "Website" di atas gradasi lembut (`bg_page_header`), kolom cari + ikon urutkan. Daftar berupa **baris ringkas**: thumbnail persegi 64dp (jika belum ada: huruf depan nama di atas gradasi biru), nama, ikon status berwarna + "Online · Diubah … oleh …", peringatan bila perlu (ada perubahan, kunci edit, isian kosong), dan ⋮ di kanan. Alamat website dan mode tidak lagi tampil di daftar (tetap ada di halaman kelola). Sempat dicoba sebagai kartu pratinjau besar, lalu diganti atas permintaan Aris. Sumber gambar (sudah ada di backend): thumbnail website sendiri (`projects.thumbnail_asset_id`), jika tidak ada → gambar template asalnya; app belum pernah mengunggah thumbnail sendiri, jadi website Rakit sendiri tetap memakai huruf depan. Untuk tes, 6 website dummy OSIS Smansa diberi gambar pratinjau lewat `POST /api/projects/{id}/thumbnail` (data Docker lokal saja, bukan seeder). | `fragment_websites.xml`, `item_website.xml`, `WebsiteAdapter`, `WebsiteUi.bindStatusIcon`, `bg_website_preview.xml` |
| **Filter status** jadi pil | Pil `Semua n · Draft n · Online n · Berubah n` berikon (gaya pil Canva, `Widget.App.Chip.Status`), bisa digeser jika tidak muat. Urutan jadi ikon di kanan kolom cari (pilihan aktif ditandai di menunya); info batas website online jadi teks kecil di bawahnya. Label "Ada perubahan" dipendekkan jadi "Berubah". | `fragment_websites.xml`, `WebsitesFragment`, `ic_sort.xml` |
| Menu ruang kerja pindah ke **Pengaturan** | Lembar dari nama organisasi di app bar kini hanya daftar untuk berpindah ruang kerja. Grup baru **Ruang kerja** di paling atas Pengaturan (hanya user login): Kelola organisasi/ruang pribadi (nama ruang kerja aktif di bawahnya), Buat organisasi baru, Gabung organisasi, Buat ruang pribadi (jika belum punya). | `sheet_workspace_picker.xml`, `WorkspacePickerSheet`, `fragment_settings.xml`, `SettingsFragment` |
| **Ikon Pesan** di app bar + halaman **Pesan** | Banner "permintaan terbit" dan "n website punya perubahan yang belum diterbitkan" tidak lagi tampil di Beranda. Gantinya ikon amplop di kanan app bar dengan angka merah (jumlah pesan, maks "9+"). Diketuk → halaman penuh **Pesan** bergaya chat: tiap pesan berupa avatar "Sistem OrgSpace" (robot mini, `ic_robot.xml`), waktu, dan gelembung berisi nama website + masalahnya + aksi. Jenis pesan: permintaan terbit (Admin/Pemilik, aksi "Periksa permintaan"), website online dengan perubahan belum diterbitkan (Admin/Pemilik, "Buka & terbitkan"), dan website dengan isian kosong (semua peran, "Lengkapi isian"). Pesan lama di atas, terbaru di bawah; ketuk gelembung → halaman kelola website itu. Banner "akun provider ditangguhkan" tetap di Beranda. | `view_app_bar_account.xml`, `MessagesFragment`, `fragment_messages.xml`, `item_message.xml`, `CreatorDashboardFragment`, `CreatorHomeViewModel` |

Catatan teknis halaman Pesan: `CreatorHomeViewModel` kini milik Activity (dipakai dashboard, tab Beranda, dan
`MessagesFragment`), jadi angka di ikon, isi halaman Pesan, dan Beranda memakai satu data. Dashboard juga ikut memanggil
`setWorkspace` agar angka tetap benar walau tab Beranda sedang tidak dibuat oleh ViewPager. Mengetuk ikon memuat ulang
data. Pesan dihitung dari halaman pertama daftar website (20 terakhir diubah), ditandai `shortcut:` di kode. Ini belum
"kotak masuk" sungguhan: belum ada riwayat, tanda sudah dibaca, atau push notification; isinya dihitung ulang dari
kondisi website saat ini, jadi pesan hilang sendiri setelah masalahnya beres.

## 33ae. Tab Template bergaya Canva + template dummy (21 Desember 2026)

Permintaan Aris: kelompokkan kategori template seperti tab Template aplikasi Canva, dan tambahkan template dummy untuk tes.

**Tampilan.** Tab Template punya dua keadaan:

| Keadaan | Isi |
|---|---|
| Jelajah (tanpa kategori & tanpa pencarian) | Cari, chip kategori, lalu **Jelajahi kategori**: kotak pastel per kategori (warna `color_tile_1..6` bergiliran, versi gelap di `values-night`) berisi dua "tangkapan layar" bertumpuk dari thumbnail template terpopuler kategori itu, disusun **dua baris yang digeser ke samping**. Di bawahnya baris carousel **Populer** (hanya jika sudah ada template yang pernah diunduh), **Terbaru**, lalu satu baris per kategori yang punya template (dengan "Lihat semua"), dan terakhir daftar **Semua template** yang dimuat terus saat di-scroll. Tombol urutan disembunyikan. |
| Hasil (kategori dipilih atau sedang mencari) | Seperti sebelumnya: chip terpilih, tombol urutan Populer/Terbaru, daftar satu kolom. Mengetuk kotak kategori atau "Lihat semua" sama dengan memilih chip kategori itu; chip **Semua** kembali ke tampilan jelajah. |

Kategori yang tampil (kotak, baris, chip) tetap mengikuti jenjang ruang kerja aktif. File: `view_gallery_browse.xml`,
`item_category_tile.xml`, `item_gallery_row.xml`, `CategoryTileAdapter`, `GalleryFragment` (header `BrowseHeaderAdapter`
di dalam `ConcatAdapter` + `ItemDecoration` untuk jarak samping daftar), `GalleryViewModel.getBrowse()`.

Catatan teknis: data jelajah diambil dengan **satu** `GET /api/templates?sort=popular&size=50` lalu dikelompokkan di HP
(`shortcut:` di `GalleryViewModel.loadBrowse`; perlu endpoint ringkasan per kategori jika galeri sudah ratusan template).
Tampilan jelajah hanya dibangun ulang jika data/kategori berubah: membangun ulang tanpa perlu mengganti semua kotak dan
carousel sehingga ketukan yang sedang berlangsung hilang (bug yang sempat terjadi saat tab baru dibuka).

**Template dummy (data dev lokal, bukan kode).** 20 template contoh diunggah sebagai `demo-provider@templateapp.test`
lewat alur upload sungguhan (sesi → potongan → cek → info → thumbnail → tandai 4 isian → kirim) sampai `published`,
sehingga galeri berisi 26 template di 11 kategori. Paketnya dibuat skrip sekali pakai di luar repo: `index.html`,
`css/style.css`, dan `img/hero.png` (gambar pratinjau mirip halaman depan website, juga dipakai sebagai thumbnail).
Data ini hanya ada di database Docker lokal dan hilang jika `docker compose down -v`.

## 33af. Header hanya di Beranda + Beranda bergaya Canva (21 Desember 2026)

**Header.** App bar dashboard pembuat website (pemilih ruang kerja "OSIS Smansa" + ikon Pesan, atau tombol Masuk untuk
tamu) hanya tampil di tab **Beranda**; tab Website, Template, dan Profil mulai langsung dari atas agar lebih lega
(`CreatorDashboardFragment`, di `onPageSelected`). Tamu menemukan tombol Masuk di Beranda.

**Beranda** disusun mengikuti Beranda aplikasi Canva (dilihat langsung di HP Aris):

| Bagian | Isi | Pengganti dari |
|---|---|---|
| Kepala bergradasi | "Hai, {nama}" kecil, judul besar di tengah bergradasi biru → ungu yang **diketik bergantian seperti mesin ketik**: kalimat diketik huruf demi huruf dengan kursor berkedip, ditahan ±3,5 detik, dihapus mundur, lalu kalimat berikutnya diketik (urutan di `ui/common/Typewriter` + `TypewriterTest`; daftar kalimat di `R.array.home_headlines`, maks 2 baris di 360dp; kursor "mati" diberi warna transparan agar baris tidak melompat; hanya berjalan saat Beranda tampil, dan diam tanpa kursor jika animasi dimatikan di HP; pembaca layar membaca kalimat utuh), kolom **Cari template** (ketuk → tab Template dengan kolom cari langsung fokus) | Sapaan besar/kecil + tombol "Mulai sekarang" |
| Lanjutkan › | Kartu pratinjau besar yang digeser ke samping (`item_website_preview`, `WebsitePreviewAdapter`); judul bisa diketuk → tab Website | Satu kartu besar + kartu kecil + "Lihat semua" |
| Yuk mulai bikin | Grid 4 kotak pastel berikon: Pakai template, Rakit sendiri, Panduan (gulir ke bagian Panduan), Ajak pengurus (hanya Pemilik/Admin organisasi → halaman Kelola organisasi) | Bagian "Mulai" (kartu besar / dua tombol) |
| Template untuk {org} › | Carousel sama seperti sebelumnya; judul bisa diketuk → tab Template dengan kategori terpilih | Tombol "Lihat semua" |
| Panduan | Tetap | – |

File: `fragment_creator_home.xml`, `view_home_section_header.xml`, `view_home_action.xml`, `bg_home_action.xml`,
`CreatorHomeFragment`, `CreatorDashboardFragment.openGallerySearch`, `GalleryViewModel.requestSearchFocus`.
`item_project_large.xml` dan `item_project_small.xml` dihapus karena tidak dipakai lagi. Pilihan "Pakai template /
Rakit sendiri" lengkap dengan penjelasannya tetap ada di sheet tombol +.

**Perbaikan ikon tak terlihat.** `ic_help`, `ic_undo`, `ic_redo`, dan `ic_sections` memakai path Material Symbols
(koordinat y −960…0) tanpa `<group android:translateY="960">`, sehingga tergambar di luar kotak dan tidak pernah
terlihat: kotak Panduan di Beranda, serta tombol bantuan/undo/redo/bagian di toolbar editor Tandai (dan tombol undo di
form editor). Keempatnya kini dibungkus group seperti ikon lain. Ikon Material Symbols baru wajib memakai group yang sama.

## 33ag. Demo pembayaran: langganan & template premium (22 Desember 2026)

Rancangan: `docs/rancangan/demo-payment-gateway.md` (bagian 11 mencatat bedanya dengan yang dibangun). Semua uangnya
palsu (Midtrans **Sandbox**); pindah ke production cukup ganti `.env`.

**Aturan.** Tiap akun boleh membuat **3 website gratis**. Website ke-4 dan seterusnya butuh **langganan**, dengan tiga
paket: **1 bulan Rp75.000** (30 hari), **3 bulan Rp350.000** (90 hari), **1 tahun Rp600.000** (365 hari). Harga diatur
lewat `.env` (`SUBSCRIPTION_PRICE_MONTHLY`, `SUBSCRIPTION_PRICE_QUARTERLY`, `SUBSCRIPTION_PRICE_YEARLY`); lama paket ada
di `SubscriptionPlan`. Lama paket disimpan di order (`payment_orders.subscription_days`, migrasi V45), jadi mengubah
harga tidak mengubah order yang sudah dibuat. Saat langganan habis, website yang dibuat **selama berlangganan** dimatikan; 3 website gratis tetap hidup.
Provider bisa menjadikan templatenya **premium** dengan harga Rp1.000–Rp10.000.000; pembeli membayar sekali lalu bisa
memakainya di semua websitenya. OrgSpace mengambil fee 10% per penjualan.

**Alur bayar (sama untuk langganan dan template):**

```
App: Bayar → POST /api/payments/subscription  (atau /api/payments/templates/{id})
  Backend: simpan payment_orders (pending) → Midtrans Snap → balas redirectUrl
App: buka redirectUrl di Custom Tab → penguji bayar di simulator Midtrans
Midtrans → POST /api/payments/midtrans/notification (webhook, publik)
  Backend: cek signature_key → tanya ulang status ke Midtrans → cek nominal → order paid
           langganan: perpanjang billing_accounts.subscription_end + hidupkan website yang dikunci
           template : catat template_purchases
App kembali dari browser → GET /api/payments/{orderCode} → "Pembayaran berhasil"
```

Kenapa begini:

- **Status lunas hanya dari Midtrans.** Tidak ada endpoint "saya sudah bayar" dari app, dan isi webhook tidak dipercaya
  begitu saja: setelah signature cocok, backend tetap bertanya `GET /v2/{order_id}/status` ke Midtrans. Nominal juga
  dicocokkan dengan `payment_orders.amount`, dan nominal itu selalu diambil backend dari database (harga langganan /
  harga template), bukan dari app.
- **Webhook boleh datang berkali-kali.** Order dikunci `SELECT ... FOR UPDATE`; order yang sudah tidak `pending`
  dilewati, jadi efek lunas hanya jalan sekali walau webhook dan app bertanya bersamaan.
- **Tanpa tunnel pun jalan.** Laptop tidak bisa menerima webhook (backend hanya `localhost`). Karena itu
  `GET /api/payments/{orderCode}` ikut bertanya ke Midtrans selama order masih `pending`. App memanggilnya otomatis
  saat user kembali dari browser.
- **Jatah gratis tidak bisa diakali.** `billing_accounts.free_used` hanya bertambah; menghapus website tidak
  mengembalikannya. Website lama sebelum fitur ini dihitung sebagai jatah gratis pemiliknya (migrasi V44).

**Tabel (V44):** `templates.is_premium` + `price`; `projects.created_with_plan` (`free`/`subscription`) +
`billing_locked`; `billing_accounts` (satu baris per user); `payment_orders`; `template_purchases`.

**Endpoint baru:**

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/billing/me` | Login | Jatah gratis terpakai, status & tanggal habis langganan, daftar paket `plans` (`id`, `months`, `days`, `price`) |
| `POST` | `/api/payments/subscription` | Login | Body `{"plan": "monthly" \| "quarterly" \| "yearly"}` (tanpa body = monthly; paket lain → 400) → `redirectUrl` |
| `POST` | `/api/payments/templates/{id}` | Login | Order template premium (409 jika gratis / sudah dibeli / milik sendiri) |
| `GET` | `/api/payments/{orderCode}` | Pemilik order | Status order |
| `POST` | `/api/payments/midtrans/notification` | Publik + signature | Webhook Midtrans |
| `GET` | `/api/providers/me/earnings` | Provider aktif | Jumlah penjualan, kotor, fee, bersih, bersih per bulan selama 6 bulan terakhir (`months`), dan rincian per template (`templates`) |
| `GET` | `/api/admin/revenue` | Admin (`is_admin`) | Pendapatan OrgSpace dari order lunas: langganan, penjualan template (kotor, fee, hak provider), total `orgspaceIncome` = langganan + fee. Tampil di dashboard web **Pendapatan** (`/dashboard/revenue`) |
| `PATCH` | `/api/providers/me/templates/{id}/pricing` | Provider pemilik | `{ premium, price }` |

`GET /api/templates/{id}` kini membawa `premium`, `price`, dan `canUse`; `GET /api/templates/{id}/package` membalas
**402 `TEMPLATE_NOT_PURCHASED`** untuk template premium yang belum dibeli. Website baru (terbit pertama, duplikat)
yang melewati jatah gratis tanpa langganan dibalas **402 `SUBSCRIPTION_REQUIRED`**. Website yang dikunci karena
langganan habis lalu coba diterbitkan, diaktifkan, atau dibangun ulang dibalas **402 `SUBSCRIPTION_EXPIRED`**; dua
kode ini dipisah supaya app bisa menampilkan copy yang tepat ("jatah habis" vs "langganan berakhir").

**Pengunci langganan habis:** `BillingService.lockExpired()` (`@Scheduled`, tiap 10 menit) menandai
`billing_locked = true` dan mematikan situsnya (`sites.status = offline`). Hosting sudah menampilkan halaman "belum
diterbitkan atau sedang dinonaktifkan" untuk situs offline, jadi tidak ada perubahan di OrgSpace-Hosting. Kartu
website (`GET /organizations/{id}/websites`) membawa `billingLocked` agar app bisa menandai website yang terkunci.
Setelah langganan diperpanjang, `extendSubscription` membuka kunci semua website pemiliknya dan menghidupkan lagi
situs yang sudah pernah terbit.

**Android:**

| Layar | Isi | File |
|---|---|---|
| Lembar bayar | Judul, harga, tombol **Bayar** → Custom Tab Midtrans; saat kembali status dicek otomatis; tombol "Cek status"; khusus debug "Salin link pembayaran". Lunas → kirim Fragment Result `payment_paid` ke layar induk | `ui/billing/PaymentSheet`, `PaymentViewModel`, `sheet_payment.xml` |
| Pop-up ajakan langganan | Kartu gradasi berisi **robot lucu** (alis "yah…", pipi merona, tangan melambai, baterai lemah di dada), judul, copy singkat, 3 poin keuntungan, tombol **Langganan sekarang / Nanti dulu**. Dua versi: `SUBSCRIPTION_REQUIRED` → "Yah, jatah gratismu sudah habis!", `SUBSCRIPTION_EXPIRED` → "Yah, langgananmu sudah berakhir" (tombol "Perpanjang sekarang"). Muncul di dialog Terbitkan (setelah lunas langsung terbit ulang) dan di halaman kelola website. Robot digambar sebagai vector dengan warna token tema, jadi biru-kuning di tema Terang/Gelap biru dan abu-putih di Gelap monokrom. Ukurannya dipas agar muat tanpa digulir di HP 6 inci (dicoba di realme 8i) | `BillingDialogs`, `dialog_subscribe_prompt.xml`, `ill_robot_subscribe.xml`, `bg_subscribe_hero.xml`, `ExportDialog`, `WebsiteManageFragment` |
| Layar Langganan | Layar penuh mirip halaman langganan di aplikasi lain: robot senang, status (jatah terpakai / "Langganan aktif sampai …"), 3 poin keuntungan, tiga kartu paket dari server (paket paling hemat terpilih otomatis dan diberi badge "Hemat X%"; badge hanya muncul kalau memang lebih murah dari bayar bulanan berulang), tombol bawah "Langganan/Perpanjang {paket} · {harga}", dan catatan "sekali bayar, tidak diperpanjang otomatis". Tombol membuka lembar bayar yang langsung membuka Midtrans. Hasil lunas diteruskan ke layar pembuka, sehingga dialog Terbitkan tetap terbit ulang otomatis. Dibuka dari **Pengaturan → Langganan** dan dari tombol pop-up jatah habis/langganan berakhir | `ui/billing/SubscriptionDialog`, `dialog_subscription.xml`, `item_subscription_plan.xml`, `ill_robot_happy.xml`, `SettingsFragment`, `BillingDialogs` |
| Pengingat langganan habis | Setiap kali app dibuka (proses baru), dashboard mengecek `/billing/me` sekali per akun. Kalau akun pernah berlangganan dan masa aktifnya sudah lewat, muncul pop-up robot "Yah, langgananmu udah habis nih" + "Website yang kamu bikin selama langganan lagi istirahat dulu. Lanjut langganan lagi yuk…", tombol **Lanjut langganan** (membuka layar Langganan) / **Nanti dulu**. Layar Langganan menulis "Langganan berakhir {tanggal}" untuk akun seperti ini | `ui/billing/ExpiredReminder`, `BillingDialogs.remindEnded`, `CreatorDashboardFragment` |
| Website terkunci | Di tab Website dan kartu "Lanjutkan" Beranda: thumbnail dan nama diredupkan, status "Terkunci" dengan ikon gembok. Tap kartu → pop-up "langgananmu sudah berakhir" → layar Langganan (menu ⋮ tetap bisa dipakai, mis. hapus). Setelah lunas, dashboard memuat ulang daftar website dan Beranda, jadi kartunya langsung kembali Online. Cache Room naik ke versi 5 (`websites.billing_locked`, auto-migration) | `WebsiteAdapter`, `WebsitePreviewAdapter`, `WebsiteUi`, `WebsitesFragment`, `CreatorHomeFragment`, `AppDatabase` |
| Galeri & unduh template | Label "Premium Rp…"; template premium yang belum dibeli menampilkan tombol **Beli** alih-alih mengunduh | `GalleryAdapter`, `TemplateDownloadFragment`, `DownloadState.NEEDS_PURCHASE` |
| Tab **Pendapatan** provider | Tab ke-4 di bottom navigation provider: total bersih, bulan ini, grafik pendapatan bersih 6 bulan terakhir (`AreaChartView` dengan format rupiah, ketuk titik untuk nominalnya), penjualan kotor, fee OrgSpace, dan rincian per template premium (termasuk yang belum terjual; tap → detail template) | `ui/provider/EarningsFragment`, `EarningsViewModel`, `fragment_earnings.xml` |
| Detail template provider | Saklar **Template premium** + harga + Simpan; ringkasan penjualan & pendapatan bersih | `TemplateDetailFragment`, `fragment_template_detail.xml` |

**Mencoba di laptop:** isi `MIDTRANS_SERVER_KEY` (Server Key dari dashboard.sandbox.midtrans.com → Settings → Access
Keys) di `.env` root, lalu `docker compose up -d`. Kosong = tombol Bayar menjawab "Pembayaran belum disiapkan". Cara
bayar di simulator: rancangan bagian 7. Key Midtrans, jatah gratis, harga paket, dan fee diteruskan dari `.env` root ke
backend oleh `docker-compose.yml` dan `docker-compose.prod.yml`. Test: `BillingPaymentIntegrationTest` (jatah 3 gratis, pengunci, webhook
signature salah/benar/dobel, nominal tidak cocok, bayar tanpa webhook).

**Uji di HP (22 Desember 2026, akun Midtrans Sandbox sungguhan, realme RMX3151):**

| Skenario | Hasil |
|---|---|
| Pengaturan → Langganan → Bayar Rp49.000 → GoPay → GoPay Simulator **Pay** → tutup tab | Lulus. App langsung menampilkan "Pembayaran berhasil."; order `paid` (`gopay`), langganan aktif 30 hari, lembar Langganan berubah jadi "Langganan aktif sampai …" |
| Galeri: template premium berlabel "Premium Rp25.000" → Beli → bayar → kembali | Lulus. Order `paid`, fee Rp2.500 tercatat, `template_purchases` terisi, lalu app langsung mengunduh template dan membuka editor. `GET /providers/me/earnings` = 1 penjualan, bersih Rp22.500 |
| Fee admin OrgSpace (22 Des): `dummy4` membeli template yang sama (order `OST-RWSNLRW3J57X`, GoPay) | Lulus. Fee Rp2.500 tercatat lagi. `GET /api/admin/revenue` (admin `dummy1`): 2 penjualan, kotor Rp50.000, fee Rp5.000, hak provider Rp45.000, pendapatan OrgSpace Rp54.000 (langganan Rp49.000 + fee). Angka sama dengan earnings provider, dan halaman dashboard **Pendapatan** menampilkannya. Akun non-admin ditolak 403 |
| Paket premium milik akun lain di HP yang sama | **Bug, sudah diperbaiki.** Paket yang sudah diunduh `dummy3` langsung terbuka di editor untuk `dummy4` tanpa beli, karena cache paket berlaku per HP. Sekarang paket yang ada di HP tetap dicek ke server (`TemplateDownloadViewModel.start`): premium yang belum dibeli menampilkan kartu Beli. Saat offline paket tetap dibuka. Server sudah aman sejak awal: terbit website dari template premium tetap ditolak tanpa pembelian |
| Langganan bayar pakai **DANA** (`dummy4`, order `OSS-F9W5LH3F2MMM`) | **Bug, sudah diperbaiki.** Halaman Midtrans menyatakan "Payment successful", tapi app tetap menunggu. Penyebabnya, DANA (Snap Open API) dicatat Midtrans dengan `order_id` miliknya sendiri, jadi `GET /v2/{order_id}/status` menjawab 404. Sekarang kalau 404, `MidtransClient.snapStatus` bertanya status lewat token Snap (`/snap/v1/transactions/{token}/status`). Server memastikan `order_id` di jawaban itu sama dengan order kita. Setelah diperbaiki: lunas lewat `dana`, langganan aktif, dan website yang tertunda langsung terbit. Catatan: endpoint status per token ini tidak ada di referensi API publik Midtrans |
| Paket langganan (22 Des): `dummy4` (aktif) → Pengaturan → Langganan | Lulus. Layar menampilkan "Langganan aktif sampai 21 Jan 2027", 3 kartu paket (1 tahun terpilih otomatis, badge "Hemat 33%"), tombol "Perpanjang 1 tahun · Rp600.000". Setelah memilih 3 Bulan, tombol berubah jadi "Perpanjang 3 bulan · Rp350.000", lalu langsung ke halaman Midtrans dan dibayar dengan DANA. Order `OSS-XF6G8N6XR8JC`: Rp350.000, 90 hari, `paid`. Langganan bertambah jadi 21 Apr 2027 |
| Pop-up jatah habis → layar Langganan: `dummy6` (jatah gratis diset 3/3 di DB lokal) terbitkan "English Club Hub" | Lulus. Pop-up robot muncul. "Langganan sekarang" membuka layar Langganan ("Jatah website gratis: 3 dari 3 terpakai", tombol "Langganan …"). Pilih 1 Bulan lalu bayar GoPay (order `OSS-HXC6RQZMLKDU`, Rp75.000, 30 hari, `paid`), dan website `english-club-hub` langsung terbit otomatis (Online, `created_with_plan = subscription`) |
| Langganan habis (22 Des): langganan `dummy6` diset lewat 1 menit di DB lokal, backend dinyalakan ulang | Lulus. Job pengunci mengunci "English Club Hub" (`billing_locked = true`, situs `offline`, halaman publik 404). Saat app dibuka dari awal, pop-up "Yah, langgananmu udah habis nih" langsung muncul, dan muncul lagi tiap app dibuka ulang. Di tab Website dan Beranda kartunya redup dengan status "Terkunci". Tap kartu → pop-up "langgananmu sudah berakhir" → Perpanjang → 1 Bulan → GoPay (order `OSS-XZWH34JJVLH7`, Rp75.000, `paid`). Website hidup lagi (`billing_locked = false`, `online`, halaman publik 200), kartu kembali Online tanpa perlu refresh manual, dan langganan aktif sampai 21 Jan 2027. Dengan langganan aktif, pop-up tidak muncul saat app dibuka |
| Cek tampilan per tema (22 Des): pop-up saat buka app, Beranda & tab Website (kartu terkunci), pop-up terkunci, layar Langganan di **Terang** dan **Gelap biru** (Gelap monokrom sudah dicek di uji sebelumnya) | Semua layar terbaca baik di kedua tema. Tiga masalah ditemukan dan diperbaiki: (1) saat `/billing/me` gagal, pesan error layar Langganan menumpuk di atas konten karena `StateView` transparan → kini berlatar `color_background` dan tombol bawah disembunyikan sampai paket termuat; (2) di Android < 15 status bar dialog layar penuh (Kelengkapan, Terbitkan, Selesai, Langganan) tetap biru di tema Terang → `FullScreenDialogs` membuat status/navigation bar transparan; (3) kartu paket terpilih berlatar cokelat kusam di Gelap biru (bawaan Material: 16% `colorSecondary` = aksen kuning) → `Widget.App.Card` memakai semburat 12% `color_primary`. Perbaikan (3) belum difoto ulang di HP. Catatan: setelah `adb disconnect/connect`, `adb reverse` ikut hilang dan app tampil "Kamu sedang offline" (cache Room tetap menandai website Terkunci) |

Catatan dari uji: Chrome di HP Aris dikunci *Kunci Aplikasi* realme, jadi halaman bayar pertama kali meminta PIN
privasi HP. Sekali waktu `adb reverse` hilang saat kembali dari browser sehingga app menampilkan "Koneksi internetmu
putus"; setelah `adb reverse` diulang, tombol **Cek status pembayaran** langsung mendapat status lunas (order tetap aman
karena status selalu ditanyakan ulang ke Midtrans). Webhook tidak dipakai saat uji (backend hanya `localhost`).

**Belum ada:** saldo & pencairan ke provider (admin payout), riwayat pembayaran di app. Saklar premium di layar
provider belum dicoba di HP (sudah tercakup integration test). Pop-up jatah habis sudah dicoba di HP dengan akun
`dummy4` (3 website gratis, tanpa langganan): terbit website ke-4 ditolak, pop-up robot muncul, dan tombol
Langganan membuka lembar bayar.

### Dashboard admin web: pantau pendapatan & tiga tema (22 Desember 2026)

- **Pendapatan** (`/dashboard/revenue`): total bersih, bulan ini, pelanggan aktif, hak provider, grafik batang 12 bulan
  (langganan + fee template), paket langganan, metode pembayaran, 5 template terlaris, dan 10 pembayaran terbaru.
  Datanya dari `GET /api/admin/revenue` (`AdminRevenueQueries`). Ringkasan (`/dashboard`) memuat grafik yang sama.
- **Tema** (`/dashboard/settings`): Terang, Gelap biru, Gelap monokrom, dengan palet yang sama seperti app. Paletnya di
  `src/app/dashboard/(panel)/panel.css` dan hanya berlaku di dalam `[data-panel]`, jadi landing page tidak ikut berubah.
  Kalau palet app berubah, ubah juga file itu. Terang/gelap disimpan di localStorage `orgspace_theme` (dipakai bersama
  halaman publik); gaya gelapnya di cookie `orgspace_dark_style` supaya server langsung merender warna yang benar.
- Kartu status infrastruktur di Ringkasan dihapus karena isinya teks tetap, bukan hasil pengecekan. Status asli ada di
  `/dashboard/system`.

## 33ah. Splash tanpa lambang + ikon di menu ⋮ (21 Desember 2026)

Keputusan Aris: splash Android 12+ tidak lagi menampilkan lambang (`windowSplashScreenAnimatedIcon` transparan;
`ic_splash*.xml` dihapus) karena logo sudah tampil di layar pembuka `StartupFragment`. Splash tidak dibuang, sebab
tanpa tema splash Android 12+ justru menampilkan ikon launcher. Menu ⋮ kartu website dan halaman kelola website kini
berikon (ubah nama, export, hapus): `PopupMenu` AndroidX dengan `setForceShowIcon`, dan menu toolbar lewat
`MenuBuilder.setOptionalIconsVisible` (belum ada API publik untuk itu).

## 34. Glosarium

| Istilah | Arti singkat |
|---|---|
| Bean | Objek yang dibuat dan dikelola Spring, lalu disuntikkan ke class lain |
| DTO | Data Transfer Object: class/record khusus untuk data yang masuk/keluar lewat API |
| Entity | Class Java yang mewakili satu baris tabel database |
| Repository | Interface untuk membaca/menulis Entity; implementasinya dibuat otomatis oleh Spring Data |
| `@Transactional` | Semua perubahan database di method itu berhasil bersama atau batal bersama |
| JWT | JSON Web Token: token bertanda tangan yang bisa diperiksa tanpa menyimpan apa pun di server |
| Hash | Sidik jari satu arah dari sebuah teks; tidak bisa dikembalikan ke teks aslinya |
| BCrypt | Algoritma hash khusus password yang sengaja lambat |
| Rotasi token | Setiap kali refresh token dipakai, token itu diganti dengan yang baru |
| Flyway | Alat yang menjalankan file SQL migrasi secara berurutan |
| Testcontainers | Library yang menyalakan service sungguhan (PostgreSQL) di Docker untuk test |
| Profile | Kumpulan konfigurasi untuk lingkungan tertentu (`dev`, `prod`, `test`) |
| OAuth | Cara "masuk dengan akun lain" (Google/GitHub) tanpa app kita pernah melihat password akun itu |
| idToken | JWT buatan Google yang menyatakan "user ini adalah X", ditandatangani Google |
| State (OAuth) | Nilai acak yang dibawa bolak-balik selama login GitHub, untuk memastikan alurnya dimulai dari app kita |
| Deep link | Alamat seperti `templateapp://...` yang membuka app Android tertentu |
| Mock / spy | Objek palsu / setengah palsu di test untuk menggantikan bagian yang lambat atau eksternal |
| Fragment | Satu layar (atau bagian layar) di dalam Activity, dengan siklus hidupnya sendiri |
| ViewModel | Penyimpan state layar yang tetap hidup walau layar dibuat ulang (mis. HP diputar) |
| LiveData | Wadah data yang memberi tahu layar setiap kali isinya berubah, hanya saat layar aktif |
| ViewBinding | Class otomatis berisi semua View ber-id dari sebuah layout |
| Hilt | Library dependency injection untuk Android (dibangun di atas Dagger) |
| Interceptor / Authenticator (OkHttp) | Kode yang menyisipi setiap request / dipanggil saat server membalas 401 |
| Android Keystore | Tempat penyimpanan kunci kriptografi yang dijaga sistem Android |
| R8 | Pengecil & pengacak kode untuk build rilis |
| Edge-to-edge | Konten app digambar sampai ke balik status bar dan navigation bar |
| Version catalog | File `libs.versions.toml` berisi semua versi library di satu tempat |
| Splash screen | Layar pembuka yang ditampilkan sistem sampai app siap |
| Back stack | Tumpukan layar yang dikunjungi; tombol kembali mengambil layar teratas |
| Lottie | Format animasi vektor berbasis JSON yang diputar oleh library Lottie |
| Trim path | Efek Lottie yang hanya menampilkan sebagian garis, dipakai untuk animasi "menggambar" |
| Credential Manager | API Android untuk login (akun Google, passkey, sandi tersimpan) lewat lembar milik sistem |
| Custom Tab | Browser (mis. Chrome) yang terbuka di dalam app, berbagi login dengan browser HP |
| Intent filter | Deklarasi di manifest tentang alamat/aksi yang bisa membuka sebuah Activity |
| DialogFragment | Dialog yang dikelola seperti Fragment, sehingga bertahan saat layar dibuat ulang |
| Bottom sheet | Panel yang muncul dari bawah layar, dipakai untuk pilihan tombol + (Pakai template / Custom) |
| Compound drawable | Ikon yang ditempel langsung di sisi TextView (`drawableStart`), tanpa ImageView terpisah |
| `generate_series` | Fungsi PostgreSQL yang membuat deret nilai (mis. satu baris per tanggal) |
| `COUNT(*) FILTER (WHERE …)` | Menghitung hanya baris yang memenuhi syarat, beberapa hitungan sekaligus dalam satu query |
| `ON CONFLICT DO NOTHING` | Lewati INSERT yang melanggar index unik, tanpa error |
| `flush()` (JPA) | Memaksa Hibernate menulis perubahan yang tertahan ke database sekarang juga |
| Bottom navigation | Baris tab di bawah layar untuk berpindah antar-bagian utama app |
| Fragment anak | Fragment di dalam Fragment lain, dikelola `getChildFragmentManager()` |
| Custom View | Class turunan `View` yang menggambar sendiri isinya di `onDraw(Canvas)` |
| `Path` / `LinearGradient` | Bentuk garis bebas / isian warna bergradasi untuk menggambar di Canvas |
| Paginasi | Memuat data sedikit demi sedikit per halaman (di sini 20 per halaman) |
| `DiffUtil` | Pembanding dua daftar untuk mencari item yang berubah, supaya RecyclerView hanya menggambar ulang yang perlu |
| Debounce | Menunggu jeda tertentu setelah aksi terakhir sebelum bertindak (mis. pencarian saat mengetik) |
| Skeleton | Kartu abu-abu berbentuk isi yang tampil selama data dimuat |
| ViewPager2 | Wadah halaman yang bisa digeser ke samping; dipakai untuk intro dan tab Dashboard Provider |
| Room | Library resmi Android untuk database SQLite: Entity (tabel), DAO (query), Database |
| `switchMap` (LiveData) | Mengganti sumber LiveData yang dipantau setiap kali nilai lain (mis. filter) berubah |
| androidTest | Test yang berjalan di HP/emulator, bukan di JVM laptop |
| Source set `debug` | Folder kode/resource yang hanya ikut ke build debug (`src/debug/`) |
| `requestDisallowInterceptTouchEvent` | Permintaan view anak agar induknya (ScrollView/ViewPager2) tidak mengambil alih geseran yang sedang berlangsung |
| Zip slip / zip bomb | ZIP berisi path `../` yang menulis ke luar folder / ZIP kecil yang mengembang sangat besar saat diekstrak |
| Upload per potongan | File dikirim sepotong-sepotong; server mencatat posisi terakhir sehingga upload bisa dilanjutkan |
| `@Async` | Method dijalankan di thread lain; pemanggil tidak menunggu |
| Fixture | Data contoh untuk test (di sini: ZIP uji per aturan) |
| WebViewAssetLoader | Cara menyajikan file lokal ke WebView lewat alamat https khusus, lebih aman daripada `file://` |
| Debounce | Menunda aksi sampai pengguna berhenti mengetik sebentar |
| `@JavascriptInterface` | Method Java yang bisa dipanggil JavaScript di WebView; harus dibatasi karena semua skrip di halaman bisa memanggilnya |
| Data URL | Gambar yang ditulis langsung sebagai teks (base64) di atribut `src` |

### 33ag. Tiga tema: Terang, Gelap biru, Gelap monokrom (21 Des 2026)

| Perubahan | Detail |
|---|---|
| Pilihan tema | Pengaturan → Tema: Ikuti sistem, Terang, **Gelap biru** (palet lama), **Gelap monokrom** (gaya nextjs.org: hitam pekat, abu-abu, tombol putih). Nama "Next.js" tidak dipakai di UI (AGENTS.md 9.1). |
| Cara kerja | Token warna kini atribut tema (`values/attrs_colors.xml`). Nilai mentah: `palette_X` (`values/colors.xml`, `values-night/colors.xml`) dan `mono_X` (`values/colors_mono.xml`). `Theme.App.Mono` hanya menimpa token. XML memakai `?attr/color_X`; Java tetap `R.color.color_X` (`res/color/color_X.xml` → `?attr`). XML tidak memakai `@color/color_X` karena `android:background` berisi warna-selector membuat crash di Android 8–9. |
| Pemasangan | `MainActivity` memanggil `setTheme(Theme_App_Mono)` setelah splash jika `ThemeStore.isMonoSaved`. Gelap biru ↔ monokrom tidak mengubah mode malam, jadi `SettingsFragment` membuat ulang Activity sendiri. |
| Mode terang | Kepala halaman (`bg_page_header`) kini gradasi dua warna toska → lavender yang memudar ke latar (token `color_header_start/end`, `color_background_clear`). |
| Tetap memakai palet mentah | Ikon launcher dan splash (digambar sistem tanpa tema app). |
