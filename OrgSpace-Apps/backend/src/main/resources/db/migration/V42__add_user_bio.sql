-- Deskripsi singkat akun di kartu Profil (diubah dari Edit profil). Null = belum diisi.
ALTER TABLE users ADD COLUMN bio VARCHAR(300);
