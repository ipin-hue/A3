
# A3 Beads Website

Website toko online handmade A3 Beads.

## Teknologi

- HTML5
- CSS3
- JavaScript
- Supabase
- WhatsApp
- Vercel

## Fitur

1. Homepage toko online.
2. Katalog produk.
3. Filter kategori.
4. Pemesanan WhatsApp.
5. Login admin.
6. Tambah produk.
7. Edit produk.
8. Hapus produk.
9. Database Supabase.

## Struktur Folder

a3-beads/
- index.html
- admin.html
- README.md
- css/style.css
- js/config.js
- js/store.js
- js/admin.js
- supabase/schema.sql

## Konfigurasi Supabase

1. Buat project Supabase.
2. Jalankan supabase/schema.sql.
3. Ambil Project URL.
4. Ambil Publishable Key atau Legacy Anon Key.
5. Masukkan ke js/config.js.

## Konfigurasi WhatsApp

Masukkan nomor WhatsApp bisnis pada:

js/config.js

Gunakan format internasional tanpa tanda +.

Contoh:
6281234567890

## Admin

1. Buka Supabase.
2. Masuk Authentication.
3. Pilih Users.
4. Tambahkan akun admin.
5. Buka admin.html untuk login.

## Menjalankan Website

Buka folder menggunakan VS Code.

Jalankan index.html menggunakan Live Server.

Untuk publikasi, upload repository ke GitHub
dan hubungkan dengan Vercel.

## Database

Supabase digunakan untuk menyimpan data produk
dan mengelola autentikasi admin.

Foto produk pada versi awal menggunakan URL gambar.
Supabase Storage dapat ditambahkan untuk upload foto.
