# Generator & Verifikasi Sertifikat - Plugin Add-on untuk SvelteKit SaaS

Desain template sertifikat, penerbitan massal dokumen kelulusan, dan halaman verifikasi keaslian via QR Code.

---

## Spesifikasi Plugin
- **Slug**: `certificates`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/certificates`
- **Total Berkas**: 10 berkas
- **Icon**: `Award`

---

## Fitur Utama
- **Desain Template Sertifikat Fleksibel**: Mendukung orientasi lanskap dan potret lengkap logo instansi, stempel digital, serta hingga 2 penandatangan.
- **Penerbitan Satuan & Massal**: Terbitkan sertifikat kelulusan, piagam prestasi, lomba, atau pelatihan secara cepat dengan penomoran otomatis.
- **QR Code Verifikasi Publik (`/verify/[code]`)**: Halaman cek keaslian dokumen instan lewat pemindaian QR Code.
- **Kontrol Status Sertifikat**: Kelola status `valid`, `revoked`, dan masa berlaku (`expired`) langsung dari panel admin.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/certificates
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/certificates-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.1.0/certificates-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Generator & Verifikasi Sertifikat.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
