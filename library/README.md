# Perpustakaan Digital Katalog Buku - Plugin Add-on untuk SvelteKit SaaS

Katalog buku fisik serta e-book PDF di halaman publik (/perpustakaan), pencarian kategori pengarang ISBN, serta sirkulasi peminjaman pengembalian di panel admin.

---

## Spesifikasi Plugin
- **Slug**: `library`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/admin/library`
- **Total Berkas**: 8 berkas
- **Icon**: `Library`

---

## Fitur Utama
- **Katalog Buku Publik OPAC (`/perpustakaan`)**: Pencarian real-time berdasarkan judul, pengarang, penerbit, ISBN, filter kategori, dan format koleksi (Cetak atau E-Book PDF).
- **Unggah Sampul Gambar serta E-Book PDF**: Penyimpanan terpadu dengan validasi magic bytes gambar (maks 5 MB) serta dokumen PDF asli (maks 25 MB).
- **Sirkulasi Peminjaman Pengembalian Otomatis (`/admin/library`)**: Pencatatan transaksi peminjam lengkap pengurangan stok otomatis, deteksi keterlambatan, dan tombol pengingat WhatsApp (`wa.me`).
- **Isolasi Multi-Tenant Subdomain Khusus**: Mendukung domain utama sekolah maupun subdomain khusus seperti `perpus.mabirhud.sch.id` langsung ke `/perpustakaan`.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/library
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/library-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.4.0/library-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Perpustakaan Digital Katalog Buku.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
