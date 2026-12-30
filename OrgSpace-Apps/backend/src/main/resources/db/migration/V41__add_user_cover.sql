-- Foto sampul profil (banner kartu Profil, seperti cover LinkedIn). Null = banner biru bawaan.
ALTER TABLE users ADD COLUMN cover_url VARCHAR(500);
