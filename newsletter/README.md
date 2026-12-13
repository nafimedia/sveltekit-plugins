# Pelanggan & Buletin - Plugin Add-on untuk SvelteKit SaaS

Manajemen daftar email pelanggan buletin dan pengiriman siaran warta berita (broadcast).

---

## Spesifikasi Plugin
- **Slug**: `newsletter`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/newsletter`
- **Total Berkas**: 4 berkas
- **Icon**: `Mail`

---

## Fitur Utama
- **Pendaftaran Buletin Publik (`/api/v1/newsletter/subscribe`)**: Terhubung langsung dengan widget berlangganan di blog sidebar, footer, dan banner CTA landing page.
- **Manajemen Daftar Pelanggan**: Tambah, filter, dan pantau status pelanggan (`active` vs `unsubscribed`) beserta sumber pendaftaran.
- **Kampanye Email Broadcast**: Susun buletin HTML dan kirim siaran warta berita ke seluruh pelanggan aktif dengan antrean email latar belakang.
- **Riwayat Siaran Terkirim**: Lacak jumlah penerima dan waktu pengiriman setiap edisi buletin.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/newsletter
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/newsletter-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/newsletter-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Pelanggan & Buletin.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
