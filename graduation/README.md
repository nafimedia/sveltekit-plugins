# Kelulusan Online SKL Digital - Plugin Add-on untuk SvelteKit SaaS

Portal pengumuman kelulusan siswa via NISN tanggal lahir, hitung mundur rilis otomatis, cetak Surat Keterangan Lulus digital ber-QR Code verifikasi, impor ekspor CSV.

---

## Spesifikasi Plugin
- **Slug**: `graduation`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/admin/graduation`
- **Total Berkas**: 9 berkas
- **Icon**: `ScrollText`

---

## Fitur Utama
- **Isolasi Multi-Tenant Subdomain Khusus**: Mendukung domain utama sekolah maupun subdomain khusus seperti `kelulusan.mabirhud.sch.id` otomatis diarahkan ke `/kelulusan` dalam 1 basis data terisolasi `tenant_id`.
- **Countdown Rilis Sinkron Server (`/kelulusan`)**: Mencegah akses hasil kelulusan sebelum waktu rilis resmi yang diatur panitia dengan hitung mundur Hari/Jam/Menit/Detik.
- **Cetak SKL Digital Ber-QR Code (`/kelulusan/verifikasi/[code]`)**: Penerbitan Surat Keterangan Lulus digital siap cetak lengkap kop surat, nilai rata-rata/mapel, tanda tangan kepala sekolah, dan QR Code verifikasi keaslian.
- **Panel Panitia Kelulusan (`/admin/graduation`)**: 4 KPI real-time, impor massal data siswa via CSV dengan template siap unduh, manajemen periode SKL, dan ekspor CSV aman.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/graduation
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/graduation-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.3.0/graduation-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Kelulusan Online SKL Digital.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
