# Puskesmas Prapatan Web

Website publik dan CMS Puskesmas Prapatan, dibangun dengan Next.js.

## Menjalankan lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Verifikasi

```bash
npm test
npm run build
npm run lint
```

Aplikasi memerlukan `POSTGRES_URL` untuk data layanan, jadwal, berita, pengguna, dan pengaturan. Tanpa variabel itu, halaman publik memakai kondisi kosong/fallback dan build dapat mencetak peringatan koneksi database.

## Kebijakan CMS dan keamanan konten

Konten HTML layanan dan berita diproses melalui `sanitizeArticleHtml` sebelum dirender. Jangan menambahkan `dangerouslySetInnerHTML` baru untuk konten CMS tanpa sanitasi ini.

- Peran CMS hanya `admin` dan `superadmin`. Manajemen akun pengguna hanya untuk `superadmin`.
- Gambar CMS menerima URL HTTP/HTTPS publik atau unggahan gambar `data:image/*;base64` terkompres (dibatasi per ukuran dan jumlah item di validasi server). Untuk skala produksi yang lebih baik, pertimbangkan migrasi penyimpanan gambar ke object storage seperti Vercel Blob.
- Setiap mutasi CMS baru wajib memvalidasi data dan mengotorisasi peran di server, termasuk API route dan server action. Validasi klien hanya bantuan UX.
- Form pengaduan publik mengirim email ke kanal resmi dan menyimpan pengaduan ke tabel `complaints` (setelah migration `008`) agar dapat ditinjau di panel admin. Jangan masukkan data medis sensitif.

## Deployment

Sediakan `POSTGRES_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, dan `NEXT_PUBLIC_SITE_URL` pada lingkungan deployment. Gunakan domain HTTPS produksi pada dua variabel URL.

### Provisioning database CMS

Sebelum deploy pertama, dan sebelum deploy versi aplikasi yang memakai tabel CMS baru, jalankan migration berikut dari lingkungan operator yang memiliki `psql` dan akses database. Jangan jalankan melalui halaman publik/admin atau request aplikasi.

```bash
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_cms_schema.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_dokter_profiles.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/003_ppid_items.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/004_website_poll.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/005_jadwal_medis.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/006_standar_pelayanan_items.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/007_news_author.sql
psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f db/migrations/008_complaints.sql
```

Migration `001` membuat tabel CMS dasar (`users`, `health_news`, `layanan_poli`, `jadwal_dokter`, `website_settings`), index, dan default setting yang belum ada. Migration `002`–`008` menambah tabel/kolom untuk profil dokter, PPID, polling website, jenis tenaga medis pada jadwal, standar pelayanan, penulis berita, dan daftar pengaduan. Semuanya aman dijalankan ulang tanpa menimpa data yang sudah ada. Jalankan sebelum application rollout yang memakai tabel terkait; akun admin awal tetap harus dibuat sesuai prosedur operator yang aman, bukan dari request runtime tanpa autentikasi.

Static guard untuk migration:

```bash
npm run test:cms-provisioning
```
