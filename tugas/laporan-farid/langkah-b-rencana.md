# Rencana Fitur Komentar Template — Langkah B (Farid)

## 1. Ringkasan Alur Besar & Aturan Wajib
- Setiap template memiliki pengaturan **"Komentar aktif"** dengan nilai default **aktif**, dan dapat diubah oleh provider pemilik template kapan saja (termasuk setelah template dipublish).
- Saat komentar aktif, client yang sudah login dapat menulis komentar (teks + emoji, maks 2.000 karakter) dan menghapus komentarnya sendiri. Tamu yang belum login tetap dapat membaca komentar, lalu diarahkan login jika ingin menulis komentar.
- Provider pemilik template dapat membaca semua komentar di template miliknya dan membalas komentar client; balasan provider memiliki badge **"Provider"**.
- Setiap komentar & balasan menampilkan foto profil, username/nama tampilan pengirim, isi komentar (teks biasa, anti-XSS), dan waktu kirim. Mengetuk foto profil mengarahkan user ke halaman profil orang tersebut.
- Semua validasi dan otorisasi dilakukan di **backend** (`comments_enabled`, kepemilikan template, kepemilikan komentar, non-blank, panjang `codePointCount` maks 2.000), migration memakai **Flyway**, dan endpoint baru muncul di Swagger UI.

## 2. Utama 1 — Di Mana Fitur Dibuat & Alasannya

1. **Sisi Client (Pembuat Website):**
   - **Tombol/ikon Komentar (beserta jumlah komentar)** di setiap kartu template galeri (`item_gallery_template.xml` dan `item_gallery_card.xml`) yang membuka **Bottom Sheet Komentar**.
   - **Menu "Komentar"** di toolbar / menu overflow `⋮` pada `TemplateEditorFragment` (`menu_template_editor.xml`) yang membuka Bottom Sheet yang sama.
   - *Alasan:* Klik kartu template di galeri saat ini langsung membuka layar download dan otomatis masuk ke editor (`TemplateOpener` → `TemplateDownloadFragment`). Memakai Bottom Sheet dari tombol di kartu dan dari dalam editor membuat client tetap bisa langsung download seperti biasa, sambil bisa membaca/menulis komentar baik sebelum download maupun saat sedang mengedit template.
2. **Sisi Provider (Penyedia Template):**
   - Bagian/tombol **"Lihat & Balas Komentar"** di layar Detail Template provider (`TemplateDetailFragment`).
   - Pintasan **"Lihat komentar"** pada menu `⋮` kartu template di `ProviderTemplatesFragment`.
   - *Alasan:* Provider langsung melihat konteks metrik/status template di detail maupun langsung membalas dari daftar "Template Anda".
3. **Pengaturan "Komentar aktif":**
   - **Switch "Komentar aktif"** di `TemplateDetailFragment` (default aktif).
   - Opsi **"Aktifkan komentar" / "Nonaktifkan komentar"** di menu `⋮` kartu pada `ProviderTemplatesFragment`.
   - *Alasan:* Tidak menyentuh wizard Upload (`UploadInfoFragment`–`UploadSendFragment`) sehingga tidak bentrok dengan pekerjaan Aris pada penyederhanaan alur upload.
4. **Cakupan Platform:**
   - **Backend API + App Android saja.**
   - *Alasan:* `OrgSpace-Website` saat ini hanya berisi landing page, dokumentasi, dan dashboard admin (belum ada login client/provider maupun galeri penuh).

## 3. Utama 2 — Alur Detail Versi Farid

### Alur Client
1. Client membuka tab **Template**, bagian *Template untuk anda* di **Beranda**, atau sedang membuka project template di **Editor**.
2. Client mengetuk tombol **Komentar** pada kartu template atau menu **Komentar** di Editor → terbuka **Bottom Sheet Komentar** yang memuat daftar komentar & balasan provider (*tambahan Farid: tombol juga menampilkan jumlah komentar*).
3. Jika user **belum login (tamu)**: daftar komentar tetap tampil, sementara form tulis diganti ajakan *"Masuk untuk menulis komentar"* dengan tombol **Masuk** menuju `LoginFragment`.
4. Jika **sudah login** dan komentar **aktif**: client menulis komentar (didukung keyboard emoji + bar emoji cepat dan penghitung `0 / 2.000`), lalu mengetuk **Kirim** → komentar langsung muncul di daftar.
5. Client dapat menghapus **komentarnya sendiri** lewat tombol/menu hapus pada komentar miliknya (ikon tidak muncul untuk komentar orang lain dan ditolak backend jika dipanggil langsung).
6. Client dapat mengetuk **foto profil** pengirim komentar/balasan untuk membuka layar **Profil Publik** user tersebut.

### Alur Provider
1. Provider membuka tab **Template Anda**, lalu membuka **Detail Template** atau menu `⋮` di kartu template.
2. Provider dapat mengubah status **"Komentar aktif"** (aktif/nonaktif) kapan saja lewat switch di detail template atau opsi di menu `⋮`.
3. Provider membuka komentar template miliknya (dari `TemplateDetailFragment` atau pintasan menu `⋮` → *Lihat komentar*).
4. Di tiap komentar client, provider mengetuk tombol **Balas**, mengetik balasan (maks 2.000 karakter, dengan bar emoji cepat), lalu **Kirim**.
5. Balasan tampil menempel di bawah komentar client yang dibalas dengan badge **"Provider"**. Provider juga dapat menghapus balasannya sendiri.

## 4. Keputusan Tampilan & Perilaku

- **Tata letak komentar & balasan:** Balasan provider tampil menempel/menjorok (*nested/indented* dengan garis aksen kiri) tepat di bawah komentar client yang dibalas, lengkap dengan badge **"Provider"**, foto profil, nama, dan waktu relatif (`RelativeTime`).
- **State UI:**
  - Kosong: *"Belum ada komentar. Jadilah yang pertama berkomentar!"* (saat aktif) atau *"Belum ada komentar."* (saat nonaktif).
  - Loading & Error: indikator loading dan tombol *Coba lagi*.
- **Perilaku saat komentar dinonaktifkan (Pilihan 1):**
  - Komentar lama **tetap tampil dan dapat dibaca client**.
  - Form tulis komentar (dan tombol balas) dihilangkan, diganti pesan *"Komentar ditutup oleh provider"*.
  - Data komentar tetap tersimpan di database dan kembali normal jika diaktifkan lagi.
- **Emoji & batas 2.000 karakter:**
  - Mendukung keyboard emoji bawaan HP **ditambah bar emoji cepat** (mis. `👍 ❤️ 🔥 👏 🎉 😍`) di atas kolom ketik.
  - Panjang komentar dihitung dengan **`codePointCount`** di backend (dan penghitung UI) agar 1 emoji dihitung sebagai **1 karakter** (maks 2.000 karakter, tidak boleh kosong/spasi saja).
- **Halaman profil saat foto profil dipencet *(catatan untuk Aris)*:**
  - Pada kondisi repo saat ini, **belum ada** halaman maupun endpoint profil publik untuk mengunjungi profil user lain (`CreatorProfileFragment` & `ProviderProfileFragment` hanya untuk akun sendiri `/api/users/me` & `/api/providers/me`).
  - Rencananya dibuat endpoint publik `GET /api/users/{id}/profile` dan layar `PublicProfileFragment` di Android (menampilkan sampul, foto profil, nama, bio, serta profil provider jika user adalah provider aktif). Bagian ini dicatat untuk diketahui/dikonfirmasi Aris saat review PR.

## 5. Rancangan Teknis

### Database (Flyway `V43__template_comments.sql`)
1. Tambah kolom di tabel `templates`:
   - `comments_enabled BOOLEAN NOT NULL DEFAULT true`
   - Perbarui `DemoGallerySeeder.java` agar fallback `comments_enabled = true` ikut diisi saat `jsonb_populate_record` sehingga seeder galeri tetap aman.
2. Tabel baru `template_comments`:
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `template_id UUID NOT NULL REFERENCES templates(id) ON DELETE CASCADE`
   - `user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE`
   - `parent_id UUID NULL REFERENCES template_comments(id) ON DELETE CASCADE`
   - `author_role VARCHAR(20) NOT NULL CHECK (author_role IN ('client', 'provider'))`
   - `body TEXT NOT NULL`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - Index: `(template_id, created_at DESC)` dan `(parent_id)`.

### Endpoint Backend API (Swagger UI)
- `GET /api/templates/{id}/comments` *(publik/opsional auth)* — daftar komentar utama + balasan provider beserta `commentsEnabled`, `totalCount`, dan `canDelete`.
- `POST /api/templates/{id}/comments` *(wajib login)* — tulis komentar baru client (tolak 403 `COMMENTS_DISABLED` jika nonaktif; validasi non-blank & `codePointCount <= 2000`).
- `DELETE /api/templates/{id}/comments/{commentId}` *(wajib login)* — hapus komentar/balasan milik sendiri (`user_id == currentUser.id()`, selain itu 403).
- `GET /api/providers/me/templates/{id}/comments` *(wajib login provider pemilik)* — daftar komentar & balasan untuk template milik provider sendiri (termasuk template non-published).
- `POST /api/providers/me/templates/{id}/comments/{commentId}/replies` *(wajib login provider pemilik)* — balasan provider (`author_role = 'provider'`, `parent_id = commentId`).
- `PATCH /api/providers/me/templates/{id}/comments-settings` *(wajib login provider pemilik)* — ubah `commentsEnabled` (`true` / `false`).
- `GET /api/users/{id}/profile` *(publik)* — data profil publik ringkas untuk navigasi saat foto profil diklik.
- Penambahan field `commentsEnabled` & `commentCount` pada DTO daftar/detail template galeri dan provider.

### Checklist Cek B.2
- [x] Sudah jelas di mana fitur komentar dibuat (client, provider, pengaturan "Komentar aktif") beserta alasannya
- [x] Sudah jelas alur detailnya dari sisi client dan provider, termasuk tambahan dari Farid
- [x] Semua poin di B.1 nomor 3 sudah punya jawaban pasti (tanpa TBD)
- [x] Rencana tidak bertentangan dengan alur besar dari Aris
- [x] Farid paham isi rencananya dan siap melanjutkan ke Langkah C

## 6. Urutan Tahap Pembuatan (Langkah C.1 — Pilihan Farid)

| Tahap | Isi | Kenapa di urutan ini |
|---|---|---|
| **1. Database** | Migration `V43__template_comments.sql` (kolom `comments_enabled` di `templates`, default `true`, dan tabel `template_comments` beserta relasi & index), update `Template.java` & fallback `DemoGallerySeeder.java` | Fondasi penyimpanan agar backend & seeder aman |
| **2. Backend API** | Endpoint komentar, balasan provider, hapus komentar, toggle aktif/nonaktif, profil publik `GET /api/users/{id}/profile`, update DTO galeri/provider, dan test | API siap dites langsung lewat Swagger sebelum disambungkan ke tampilan |
| **3. Tampilan Provider** | Switch "Komentar aktif" & lihat/balas komentar di `TemplateDetailFragment` serta pintasan menu `⋮` di `ProviderTemplatesFragment` | Provider mengatur status aktif dan membalas komentar lebih dulu |
| **4. Tampilan Client & Profil Publik** | Bottom Sheet Komentar (nested balasan badge "Provider", bar emoji cepat, counter 2.000, state tamu/kosong/nonaktif), tombol di kartu galeri & Editor, serta `PublicProfileFragment` | Menyambungkan seluruh alur interaksi user |
