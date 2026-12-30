# Galeri demo (seed dev)

Dipakai `DemoGallerySeeder` saat `SEED_DEMO_TEMPLATES=true`: 26 template tayang milik
`demo-provider@templateapp.test`, agar galeri tidak kosong setelah clone.

- `gallery.json`: baris `templates`, `template_checks`, `template_check_issues` (nama kolom = nama kolom tabel).
- `{id}/source.zip`, `{id}/package.zip`, `{id}/thumbnail.*`: file yang disalin ke folder `uploads/templates/{id}/`.

Id template jangan diubah: `manifest.json` di dalam `package.zip` menyimpan id itu.

## Mengekspor ulang dari database lokal

Untuk menambah template, unggah dan Kirim lewat app dengan akun demo sampai tayang, lalu jalankan dari root repo:

```bash
OUT=OrgSpace-Apps/backend/src/main/resources/seed/gallery
docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "
with p as (select * from templates where status = \$\$published\$\$),
c as (select c.* from template_checks c join p on p.id = c.template_id),
i as (select i.* from template_check_issues i join c on c.id = i.check_id)
select json_build_object(
 \$\$templates\$\$, (select json_agg(to_jsonb(p) - \$\$provider_id\$\$ - \$\$folder_id\$\$ - \$\$expiry_notified_at\$\$ order by published_at) from p),
 \$\$checks\$\$, coalesce((select json_agg(c order by template_id, version) from c), \$\$[]\$\$),
 \$\$issues\$\$, coalesce((select json_agg(i) from i), \$\$[]\$\$))"' > $OUT/gallery.json
for id in $(docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "select id from templates where status = \$\$published\$\$"'); do
  mkdir -p $OUT/$id
  for f in source.zip package.zip thumbnail.jpg thumbnail.png thumbnail.webp; do
    docker compose cp backend:/app/uploads/templates/$id/$f $OUT/$id/ 2>/dev/null
  done
done
```

Cek dulu isi ZIP baru: jangan ada data pribadi (email, nomor HP, foto orang sungguhan).
