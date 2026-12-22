-- Paket langganan 1 bulan / 3 bulan / 1 tahun: lama perpanjangan disimpan per order saat order dibuat,
-- jadi mengubah paket atau harga tidak mengubah order yang sudah dibayar. Null = order lama (30 hari).
ALTER TABLE payment_orders ADD COLUMN subscription_days integer;
