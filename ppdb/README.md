# PPDB / SPMB Online Sekolah & Madrasah - Plugin Add-on untuk SvelteKit SaaS

Portal pendaftaran siswa baru daring multi-tenant, gelombang & kuota jalur seleksi, unggah berkas PDF/foto, kartu bukti pendaftaran, cek status kelulusan, template WA, dan ekspor CSV.

---

## Spesifikasi Plugin
- **Slug**: `ppdb`
- **Versi**: `v1.1.0`
- **Rute Utama**: `/admin/ppdb`
- **Total Berkas**: 10 berkas
- **Icon**: `GraduationCap`

---

## Fitur Utama
- **Isolasi Multi-Tenant & Multi-Domain**: Siap melayani portal sekolah utama maupun subdomain/custom domain khusus PPDB (misalnya `ppdb.mabirhud.sch.id` otomatis diarahkan ke `/ppdb` dari root `/`) dalam 1 basis data terisolasi `tenant_id`.
- **Manajemen Gelombang, Kuota & Jadwal**: Pengaturan gelombang PPDB per tahun ajaran, daftar jalur seleksi (`Zonasi`, `Prestasi`, `Afirmasi`, `Pindahan`), pilihan program/jurusan, serta batas kuota real-time.
- **Formulir Publik & Unggah Berkas (`/ppdb`)**: Pendaftaran daring responsif dengan validasi NISN duplikat per gelombang, unggah berkas KK/Akta/Rapor/Ijazah/Foto/Sertifikat, dan cetak kartu bukti pendaftaran (`PPDB-YYYY-NNNN`).
- **Cek Status & Kontrol Publikasi Pengumuman (`/ppdb/cek-status`)**: Pelacakan progres verifikasi berkas oleh calon siswa dan penyembunyian hasil akhir hingga panitia membuka saklar publikasi pengumuman.
- **Notifikasi WhatsApp Otomatis (`wa.me`)**: Kirim template pesan status pendaftaran (`Menunggu Verifikasi`, `Terverifikasi`, `Diterima`, `Cadangan`, `Tidak Diterima`) langsung ke WhatsApp orang tua beserta tautan cek status.
- **Panel Panitia & Ekspor CSV (`/admin/ppdb`)**: 4 KPI ringkasan real-time, verifikasi berkas per lampiran, pengaturan domain/landing PPDB, serta ekspor data pendaftar CSV aman dari injeksi rumus.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/ppdb
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/ppdb-v1.1.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.2.1/ppdb-v1.1.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul PPDB / SPMB Online Sekolah & Madrasah.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
