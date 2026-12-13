# Repository Dokumen & SOP TI - Plugin Add-on untuk SvelteKit SaaS

Pusat regulasi tata kelola, kebijakan keamanan informasi, SOP operasional teknis, dan user manual.

---

## Spesifikasi Plugin
- **Slug**: `documents`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/documents`
- **Total Berkas**: 17 berkas
- **Icon**: `BookOpen`

---

## Fitur Utama
- **Repository Dokumen & Arsip Terpusat**: Kelola surat keputusan (SK), tata tertib, SOP, kalender akademik, dan brosur sekolah.
- **Kontrol Akses & Versi**: Atur tingkat akses (`public`, `internal`, `restricted`), status efektif, siklus review, dan riwayat revisi versi.
- **Portal Unduhan Publik (`/sop`)**: Halaman publik rapi untuk orang tua & siswa membaca pratinjau maupun mengunduh berkas PDF.
- **Audit Log & Penghitung Unduhan**: Pantau jumlah unduhan dokumen dan ekspor rekap daftar dokumen ke format CSV.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/documents
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/documents-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.1.0/documents-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Repository Dokumen & SOP TI.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
