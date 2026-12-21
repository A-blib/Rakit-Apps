# Laporan Langkah C — Pembuatan Fitur Komentar Template

- **Dikerjakan oleh:** Farid
- **Branch:** `farid/fitur-komentar`
- **Referensi Rencana:** [langkah-b-rencana.md](./langkah-b-rencana.md)

---

## 1. Urutan Tahap & Ringkasan Hasil Tiap Tahap

Urutan pembuatan mengikuti kesepakatan pada Langkah B: **1. Database → 2. Backend API → 3. Tampilan Provider → 4. Tampilan Client & Profil Publik**.

| No | Tahap | Commit | Ringkasan Hasil & Verifikasi |
|---|---|---|---|
| 1 | **Database** | `1005b93` (`feat: tabel komentar template`) | Menambahkan migrasi Flyway `V43__template_comments.sql` (kolom `templates.comments_enabled` default `true`, tabel `template_comments`, foreign key `ON DELETE CASCADE`, constraint panjang isi 1–2000 karakter & role `CLIENT`/`PROVIDER`, serta 2 index). Memperbarui entity `Template.java` dan fallback JSON pada `DemoGallerySeeder.java`. Diverifikasi lewat rebuild container Docker `backend`, migrasi Flyway v43 sukses, dan seluruh 32 template lokal memiliki `comments_enabled = true`. |
| 2 | **Backend API** | `62db2ce` (`feat: backend api komentar template dan profil publik`) | Menambahkan package `com.aris.templateapp.comment` (entity, repository, service, controller client & provider, DTO), endpoint profil publik `GET /api/users/{id}/profile` (tanpa email), error code khusus (`COMMENTS_DISABLED`, `COMMENT_FORBIDDEN`, `COMMENT_NOT_FOUND`), aturan keamanan publik di `SecurityConfig`, serta flag `commentsEnabled` + `commentCount` di API galeri dan dashboard provider. Lolos `TemplateCommentIntegrationTest`, `GalleryIntegrationTest`, dan `DemoGallerySeederTest` (11 test: 0 gagal, 0 error, 0 skip). |
| 3 | **Tampilan Provider** | `6a3b401` (`feat: tampilan komentar sisi provider`) | Menambahkan DTO & `TemplateCommentRepository` di Android, komponen bersama `TemplateCommentsSheet`, `TemplateCommentsViewModel`, dan `TemplateCommentsAdapter` (termasuk tampilan balasan resmi dengan badge **Provider**), serta menghubungkannya ke `TemplateDetailFragment` (switch **Komentar aktif** + tombol **Lihat & balas komentar**) dan menu `⋮` pada daftar template di `ProviderTemplatesFragment`. Build debug Gradle sukses (`assembleDebug`) dan terpasang di emulator. |
| 4 | **Tampilan Client & Profil Publik** | `2c5f3a2` (`feat: tampilan komentar sisi client dan profil publik`) | Membuat `PublicProfileFragment` (`fragment_public_profile.xml`, `PublicProfileViewModel`, terdaftar di `nav_graph.xml`) yang dibuka saat avatar/nama pengirim komentar diketuk, menambahkan tombol **Komentar** di setiap kartu template (`GalleryAdapter`, `GalleryFragment`, `CreatorHomeFragment`), dan menambahkan aksi komentar pada toolbar overflow `TemplateEditorFragment` (`menu_template_editor.xml`). Build & unit test Gradle (`assembleDebug testDebugUnitTest`) sukses tanpa error. |

---

## 2. Perubahan Database & Daftar Endpoint Baru

### Perubahan Database (`V43__template_comments.sql`)

1. **Tabel `templates`:**
   - Menambahkan kolom `comments_enabled BOOLEAN NOT NULL DEFAULT true`.
2. **Tabel baru `template_comments`:**
   - `id UUID PRIMARY KEY`
   - `template_id UUID NOT NULL REFERENCES templates(id) ON DELETE CASCADE`
   - `user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE`
   - `parent_id UUID REFERENCES template_comments(id) ON DELETE CASCADE`
   - `author_role VARCHAR(16) NOT NULL` (`CLIENT` atau `PROVIDER`)
   - `body TEXT NOT NULL` (validasi panjang trimmed 1–2.000 karakter)
   - `created_at TIMESTAMPTZ NOT NULL`
3. **Index:**
   - Index pada `(template_id, created_at)` dan `(parent_id)`.

### Daftar Endpoint Baru

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/templates/{id}/comments` | Publik (auth opsional) | Mengambil daftar komentar utama beserta balasan resmi provider, status `commentsEnabled`, dan jumlah komentar (`commentCount`). |
| `POST` | `/api/templates/{id}/comments` | Auth (Client) | Menulis komentar baru pada template yang komentarnya aktif (`201 Created`). |
| `DELETE` | `/api/templates/{id}/comments/{commentId}` | Auth (Penulis komentar) | Menghapus komentar milik sendiri (`204 No Content`). |
| `GET` | `/api/providers/me/templates/{id}/comments` | Auth (Provider pemilik) | Mengambil daftar komentar untuk template milik provider di mode Provider. |
| `POST` | `/api/providers/me/templates/{id}/comments/{commentId}/replies` | Auth (Provider pemilik) | Mengirim balasan resmi provider terhadap komentar client (`201 Created`). |
| `PATCH` | `/api/providers/me/templates/{id}/comments-settings` | Auth (Provider pemilik) | Mengubah pengaturan `commentsEnabled` (aktifkan / nonaktifkan komentar template). |
| `GET` | `/api/users/{id}/profile` | Publik | Mengambil profil publik pengirim komentar (username, avatar, bio/role tanpa menampilkan email). |

Selain endpoint baru di atas, payload endpoint daftar & detail template pada sisi galeri dan provider juga diperbarui untuk menyertakan `commentsEnabled` dan `commentCount`.

---

## 3. Tangkapan Layar (Tampilan Provider & Client)

### Tampilan Provider
- **Detail Template Provider (switch *Komentar aktif* & tombol *Lihat & balas komentar*):**
  ![Detail Template Provider](screenshots/provider-detail-komentar.png)
- **Bottom Sheet Komentar sisi Provider:**
  ![Sheet Komentar Provider](screenshots/provider-sheet-komentar.png)

### Tampilan Client
- **Galeri Template Client (tombol *Komentar* di setiap kartu template):**
  ![Galeri Komentar Client](screenshots/client-galeri-komentar.png)
- **Bottom Sheet Komentar sisi Client:**
  ![Sheet Komentar Client](screenshots/client-sheet-komentar.png)

---

## 4. Checklist Verifikasi C.3 (Disetujui Farid)

Seluruh poin pemeriksaan C.3 telah diverifikasi dan disetujui oleh Farid (`oke`):

**Backend (lewat Swagger: `http://localhost:8080/swagger-ui.html`)**

- [x] `docker compose ps` → semua layanan **Up**, backend menyala setelah migration
- [x] Login sebagai client (`dummy3`), tulis komentar di template yang komentarnya aktif → berhasil
- [x] Tulis komentar kosong atau cuma spasi → ditolak
- [x] Tulis komentar lebih dari 2.000 karakter → ditolak; tepat 2.000 karakter → berhasil
- [x] Tulis komentar berisi emoji → tersimpan, dan saat diambil lagi emojinya tetap utuh
- [x] Tanpa login, tulis komentar → ditolak
- [x] Provider pemilik menonaktifkan komentar → client tidak bisa menulis komentar baru (ditolak API)
- [x] Provider yang **bukan** pemilik template mencoba membalas atau mengubah pengaturan → ditolak
- [x] Client lain mencoba menghapus komentar `dummy3` → ditolak

**Tampilan (app di emulator)**

- [x] Menu komentar muncul di tempat yang ditentukan di rencana Langkah B dan bisa dibuka
- [x] Client bisa menulis komentar, dan komentarnya langsung tampil
- [x] Setiap komentar dan balasan menampilkan foto profil dan username pengirim
- [x] Foto profil dipencet → masuk ke halaman profil orang tersebut
- [x] Emoji bisa dikirim oleh client maupun provider dan tampil dengan benar
- [x] Komentar lebih dari 2.000 karakter tidak bisa dikirim, dan ada pesan yang jelas
- [x] Provider bisa melihat komentar dan membalas, balasan tampil dengan badge "Provider" di sisi client
- [x] Pengaturan "Komentar aktif" ada di tempat yang ditentukan di rencana Langkah B, dengan nilai default aktif
- [x] Saat komentar dinonaktifkan, form komentar hilang, muncul pesannya, dan komentar lama tampil atau tersembunyi sesuai pilihan di rencana Langkah B
- [x] User yang belum login bisa melihat komentar, tapi diarahkan login kalau mau menulis
- [x] Tampilan kosong ("Belum ada komentar"), loading, dan error muncul dengan benar
- [x] App tidak crash selama tes

---

## 5. Bagian Rencana yang Berubah Saat Pembuatan

1. **Judul awal sheet komentar di `TemplateEditorFragment`:**
   - Pada rancangan awal diasumsikan manifest template menyimpan field nama template, namun `TemplateManifest` di kode Android tidak memiliki field `.name`. Solusinya, `TemplateEditorFragment` meneruskan `viewModel.projectName()` sebagai judul awal sheet lalu otomatis diperbarui oleh `data.templateName` saat respons API komentar tiba.
2. **Sinkronisasi jumlah komentar otomatis via `FragmentResult`:**
   - Ditambahkan pengiriman event `TemplateCommentsSheet.RESULT_CHANGED` ke parent fragment agar `TemplateDetailFragment`, `ProviderTemplatesFragment`, dan `GalleryFragment` langsung menyegarkan data/jumlah komentar setelah pengguna menambah, membalas, atau menghapus komentar tanpa perlu menutup-buka halaman.

---

## 6. Kendala & Cara Mengatasinya

1. **Seeder `DemoGallerySeeder` menyisipkan `NULL` ke kolom `comments_enabled`:**
   - *Kendala:* Query `jsonb_populate_record(NULL::templates, e)` menghasilkan `NULL` untuk kolom yang tidak ada di `gallery.json`, sehingga melewati `DEFAULT true` milik PostgreSQL dan memicu pelanggaran `NOT NULL` saat backend menyala.
   - *Solusi:* Menyisipkan `jsonb_build_object('comments_enabled', true)` sebelum penggabungan objek JSON `e` di `DemoGallerySeeder.java` sehingga template hasil seed otomatis memiliki `comments_enabled = true`.
2. **Field request pada `TemplateCommentIntegrationTest`:**
   - *Kendala:* Helper pendaftaran provider di test sempat gagal validasi HTTP `400` karena memakai nama field lama.
   - *Solusi:* Menyesuaikan payload dengan kontrak `ProviderOnboardingRequest` (`agreedToTerms`) hingga seluruh 11 integration test lolos tanpa error.
3. **Referensi field pada `TemplateEditorFragment` saat build Android:**
   - *Kendala:* Build pertama sempat gagal kompilasi karena mengakses `data.manifest.name` yang tidak tersedia di model `TemplateManifest`.
   - *Solusi:* Menggantinya dengan `viewModel.projectName()` sehingga build Gradle (`assembleDebug` dan `testDebugUnitTest`) bersih tanpa error.
