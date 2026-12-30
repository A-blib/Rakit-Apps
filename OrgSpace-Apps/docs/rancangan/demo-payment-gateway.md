# Demo Payment Gateway (Langganan & Template Premium)

> **Status:** sudah dibangun (backend + Android, 21–22 Desember 2026) dan diuji di HP dengan akun Midtrans Sandbox
> sungguhan (langganan + beli template premium lewat GoPay Simulator, 22 Desember 2026).
> Yang berbeda dari rancangan ini dicatat di bagian 11.
>
> Dibuat: 21 Desember 2026. Konteks: tugas kuliah. Semua pembayaran memakai **Midtrans Sandbox** (uang palsu).
> Kode ditulis supaya pindah ke production cukup dengan mengganti konfigurasi (bagian 9), tanpa mengubah kode.

---

## 1. Keputusan yang sudah final

| Keputusan | Isi |
|---|---|
| Gateway | **Midtrans Sandbox**, memakai **Snap** (halaman bayar Midtrans). Backend membuat transaksi lalu menerima `redirect_url`, dan app membuka link itu di browser. |
| Uang | Tidak ada uang sungguhan. Simulasi bayar lewat simulator Midtrans di browser. |
| Kuota gratis client | Tiap akun pembuat website boleh membuat **3 website gratis**, apa pun templatenya. |
| Langganan | Website ke-4 dan seterusnya butuh **langganan bulanan**. Selama langganan aktif, jumlah website tidak dibatasi. |
| Langganan habis | Website yang dibuat **selama masa langganan** dinonaktifkan. **3 website dari masa gratis tetap hidup.** |
| Template premium | Saat upload, provider menentukan template **gratis atau premium**. Kalau premium, provider mengisi harga. |
| Fee OrgSpace | Diambil **otomatis per transaksi** template premium. Provider **tidak perlu deposit** di depan. |
| Tanpa QRIS modifikasi | Rencana QRIS statis → dinamis **dibatalkan**: backend tidak bisa tahu uang benar-benar masuk dan tidak aman. Semua status bayar hanya berubah lewat **webhook gateway yang diverifikasi**. |

---

## 2. Pertanyaan terbuka (putuskan sebelum coding)

| # | Pertanyaan | Usulan default |
|---|---|---|
| 1 | Kuota 3 website dihitung **per akun** (`projects.created_by`) atau **per organisasi** (`projects.organization_id`)? | Per akun, sesuai kalimat "batasan per account" |
| 2 | Kalau client berlangganan lagi, apakah website yang nonaktif langsung hidup kembali? | Ya, otomatis hidup lagi |
| 3 | Kalau client menghapus salah satu dari 3 website gratis, apakah jatah gratisnya kembali? | Tidak, supaya tidak bisa diakali dengan hapus-buat ulang |
| 4 | Harga langganan per bulan? | Rp49.000 (di bawah Rp100.000 supaya MDR QRIS 0% kalau nanti production) |
| 5 | Besar fee OrgSpace per penjualan template premium? | 10% |
| 6 | "Nonaktif" artinya apa? | Website publik menampilkan halaman "Website sedang nonaktif", editor jadi hanya-baca. Data tidak dihapus |
| 7 | Client yang sudah membeli template premium: sekali beli untuk selamanya, atau per website? | Sekali beli, bisa dipakai di semua website miliknya |
| 8 | Bagaimana hasil penjualan sampai ke provider? | Di demo cukup dicatat sebagai **saldo provider**. Penarikan (payout) disimulasikan dengan tombol admin "Tandai sudah dicairkan" |

---

## 3. Alur pembayaran (sama untuk langganan dan template premium)

```
App: tekan "Bayar"
  → Backend: buat payment_orders (status PENDING), panggil Midtrans Snap API
  → Midtrans: balas token + redirect_url
  → App: buka redirect_url di browser (Custom Tab)
  → Penguji: pilih QRIS / GoPay di halaman Midtrans → simulasi bayar (bagian 7)
  → Midtrans: kirim webhook ke backend
  → Backend: verifikasi signature → cek ulang status ke API Midtrans → ubah order jadi PAID
       • langganan  → perpanjang subscriptions, hidupkan website yang nonaktif
       • template   → catat template_purchases + saldo provider (harga − fee)
  → App: kembali dari browser, panggil GET status order, tampilkan "Pembayaran berhasil"
```

Aturan penting:
- **Hanya webhook yang terverifikasi yang boleh mengubah status jadi PAID.** Tidak ada endpoint "saya sudah bayar" dari app.
- **Nominal ditentukan backend** dari harga langganan atau harga template di database, tidak pernah dari input app.
- **Webhook idempoten:** Midtrans bisa mengirim webhook yang sama lebih dari sekali. Order yang sudah PAID tidak diproses ulang.

---

## 4. Database (migrasi baru, mulai V44)

| Tabel / kolom | Isi |
|---|---|
| `templates.is_premium` (boolean, default false), `templates.price` (integer rupiah, null kalau gratis) | Ditentukan provider saat upload |
| `subscriptions` | `user_id`, `status` (`active`/`expired`), `current_period_end`, `created_at`, `updated_at` |
| `payment_orders` | `id`, `order_code` (unik, dikirim ke Midtrans sebagai `order_id`), `user_id`, `type` (`subscription`/`template`), `template_id` (null untuk langganan), `amount`, `platform_fee`, `status` (`pending`/`paid`/`expired`/`failed`), `gateway_transaction_id`, `payment_type` (qris, gopay, dll.), `paid_at`, `created_at` |
| `template_purchases` | `user_id`, `template_id`, `order_id`, `created_at`. Unik per (`user_id`, `template_id`) |
| `provider_ledger` | `provider_id`, `order_id`, `amount` (hasil bersih), `type` (`sale`/`payout`), `created_at`. Saldo provider = jumlah `sale` − jumlah `payout` |
| `projects.created_with_plan` (`free`/`subscription`) | Diisi saat project dibuat. Dipakai untuk menentukan website mana yang nonaktif saat langganan habis |

Status situs nonaktif memakai kolom `sites.status` yang sudah ada (nilai baru, misalnya `locked`), supaya hosting cukup mengecek satu kolom.

---

## 5. Endpoint backend

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/billing/me` | Login | Kuota terpakai (x/3), status langganan, tanggal habis |
| `POST` | `/api/payments/subscription` | Login | Buat order langganan, balas `redirect_url` |
| `POST` | `/api/payments/templates/{id}` | Login | Buat order beli template premium, balas `redirect_url` |
| `GET` | `/api/payments/{orderCode}` | Pemilik order | Status order (dipanggil app setelah kembali dari browser) |
| `POST` | `/api/payments/midtrans/notification` | **Publik**, wajib signature valid | Webhook dari Midtrans |
| `GET` | `/api/providers/me/earnings` | Provider | Saldo dan riwayat penjualan |
| `POST` | `/api/admin/payouts/{providerId}` | Admin | Demo: tandai saldo provider sudah dicairkan |

Pengecekan kuota ada di backend, saat **membuat project baru**: kalau akun sudah punya 3 project bertanda `free` dan tidak punya langganan aktif, backend membalas error khusus (misalnya `SUBSCRIPTION_REQUIRED`), lalu app menampilkan pop-up "Harus langganan".

Kalau template premium belum dibeli, pemakaiannya juga ditolak di backend dengan error `TEMPLATE_NOT_PURCHASED`.

---

## 6. Keamanan webhook

1. Hitung `SHA512(order_id + status_code + gross_amount + SERVER_KEY)`, lalu bandingkan dengan `signature_key` dari webhook. Kalau tidak cocok, balas 401 dan abaikan.
2. Cek ulang status lewat API Midtrans `GET /v2/{order_id}/status`. Jangan hanya percaya isi webhook.
3. Pastikan `gross_amount` sama dengan `payment_orders.amount`.
4. Pemetaan status Midtrans:
   - `settlement`, `capture` → `paid`
   - `pending` → tetap `pending`
   - `expire` → `expired`
   - `cancel`, `deny`, `failure` → `failed`
5. `MIDTRANS_SERVER_KEY` hanya ada di `.env` backend. Jangan ditaruh di app Android dan jangan di-commit.

> Cek ulang rumus signature dan nama status di dokumentasi Midtrans sebelum coding.

---

## 7. Cara simulasi bayar (sandbox)

Aplikasi DANA, GoPay, atau m-banking asli **tidak bisa** membayar transaksi sandbox. Penggantinya adalah simulator website milik Midtrans:

1. Di app, tekan **Bayar**. Halaman Snap Midtrans terbuka di browser.
2. Pilih **QRIS** atau **GoPay**.
3. **QRIS:** salin URL gambar QR, buka `https://simulator.sandbox.midtrans.com/v2/qris/index`, tempel URL-nya, lalu bayar.
4. **GoPay di HP:** browser langsung diarahkan ke GoPay Simulator; ikuti petunjuk di halaman itu. Di laptop, GoPay menampilkan QR yang dibayar lewat simulator QRIS di atas.
5. Kembali ke app. Status dicek otomatis (app bertanya ke backend, backend bertanya ke Midtrans), jadi webhook tidak wajib saat uji di laptop.

Khusus build **debug**, app menampilkan tombol **"Salin link pembayaran"** supaya link Snap bisa dibuka di browser lain atau dibagikan ke penguji.

> Akun sandbox versi lama (sebelum 4 November 2024) memakai simulator lama: `https://simulator.sandbox.midtrans.com/qris/index`
> dan `https://simulator.sandbox.midtrans.com/gopay/ui/index`. Sumber: docs.midtrans.com "Testing Payment on Sandbox"
> (dicek 22 Desember 2026).

---

## 8. Menjalankan di laptop (development)

Tambahan di `.env` root:

```
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxx   # dari dashboard sandbox Midtrans
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxx
MIDTRANS_IS_PRODUCTION=false
PLATFORM_FEE_PERCENT=10
SUBSCRIPTION_PRICE_MONTHLY=75000
SUBSCRIPTION_PRICE_QUARTERLY=350000
SUBSCRIPTION_PRICE_YEARLY=600000
```

Webhook butuh alamat publik, karena backend hanya ada di `localhost:8080`:

```bash
cloudflared tunnel --url http://localhost:8080     # atau: ngrok http 8080
```

URL publik yang muncul ditambah `/api/payments/midtrans/notification` diisi di dashboard sandbox Midtrans → Settings → Payment → Notification URL. URL tunnel berganti setiap kali dijalankan ulang.

Cadangan kalau tunnel tidak bisa dipakai: saat app memanggil `GET /api/payments/{orderCode}`, backend ikut bertanya status ke API Midtrans. Dengan begitu demo tetap jalan tanpa webhook.

---

## 9. Pindah ke production nanti

Kode tidak berubah. Yang perlu dilakukan:

1. Daftar akun Midtrans production dan lolos verifikasi usaha (KTP, NPWP, rekening, data usaha).
2. Aktifkan metode pembayaran di dashboard production (QRIS, GoPay, dan lainnya).
3. Ganti `MIDTRANS_SERVER_KEY` / `MIDTRANS_CLIENT_KEY` ke key production, lalu set `MIDTRANS_IS_PRODUCTION=true`.
4. Ganti Notification URL ke domain asli yang memakai HTTPS.
5. Pastikan tombol debug "Salin link pembayaran" tidak ada di build rilis.
6. Penyaluran hasil penjualan ke provider memakai fitur payout resmi (misalnya Midtrans Iris) atau gateway dengan split payment, bukan transfer manual. Ini juga perlu dicek dari sisi aturan.

Setelah production, QRIS-nya asli dan bisa dibayar dari aplikasi apa pun yang mendukung QRIS: DANA, GoPay, OVO, ShopeePay, dan m-banking (termasuk Bank Jago).

---

## 10. Urutan pengerjaan yang disarankan

1. Putuskan pertanyaan terbuka di bagian 2.
2. Migrasi V44: tabel dan kolom di bagian 4.
3. Backend: klien Midtrans Snap, endpoint pembayaran, webhook beserta verifikasinya, dan integration test (webhook valid, signature salah, nominal tidak cocok, webhook dobel).
4. Backend: cek kuota saat membuat project, job harian yang mengunci website saat langganan habis.
5. Android: pop-up langganan, layar status langganan, toggle premium dan harga di upload template, tombol beli template, layar saldo provider.
6. Uji alur penuh di sandbox dengan HP asli, lalu catat hasilnya di `docs/dokumentasi-project.md`.

---

## 11. Yang dibangun dan bedanya dari rancangan

Pertanyaan terbuka bagian 2 memakai usulan default, kecuali yang ditandai **beda**:

| # | Hasil |
|---|---|
| 1–5, 7 | Sesuai usulan: kuota per akun (`projects.created_by`), langganan lagi menghidupkan website yang dikunci, hapus website tidak mengembalikan jatah gratis (`billing_accounts.free_used`), langganan sekarang tiga paket (1 bulan Rp75.000, 3 bulan Rp350.000, 1 tahun Rp600.000; keputusan Aris 22 Des 2026, sebelumnya Rp49.000 / 30 hari), fee 10%, template premium sekali beli untuk semua website. Semua angka bisa diubah lewat `.env` (`SUBSCRIPTION_PRICE_MONTHLY/QUARTERLY/YEARLY`, `PLATFORM_FEE_PERCENT`, `BILLING_FREE_WEBSITES`) |
| 6 | **Beda:** website yang dikunci dimatikan (`sites.status = offline`, Hosting menampilkan halaman "sedang dinonaktifkan") dan tidak bisa diterbitkan/diaktifkan/dibangun ulang. Editor **tidak** dijadikan hanya-baca: draf tetap bisa diubah, hanya tidak bisa tayang |
| 8 | **Beda:** belum ada saldo & pencairan. Provider melihat ringkasan penjualan (jumlah, pendapatan bersih setelah fee) yang dihitung langsung dari `payment_orders` lunas. Tabel `provider_ledger` dan endpoint admin `POST /api/admin/payouts/{providerId}` **belum dibuat**. Admin melihat pendapatan OrgSpace (langganan + fee) dan total hak provider di `GET /api/admin/revenue` / dashboard **Pendapatan** |

Bedanya dengan bagian 4: tabel `subscriptions` diganti satu baris per user di `billing_accounts` (`free_used`,
`subscription_end`); website yang dikunci ditandai `projects.billing_locked`. Pengunci berjalan tiap 10 menit
(`app.billing.lock-check-interval`), bukan harian. Detail teknis: `docs/dokumentasi-project.md` bab 33ag.
