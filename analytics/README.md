# Analitik Web Mandiri - Plugin Add-on untuk SvelteKit SaaS

Pelacakan lalu lintas pengunjung ramah privasi (zero-cookie), sumber trafik, dan artikel terpopuler.

---

## Spesifikasi Plugin
- **Slug**: `analytics`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/analytics`
- **Total Berkas**: 7 berkas
- **Icon**: `ChartColumn`

---

## Fitur Utama
- **Pelacakan Zero-Cookie Ramah Privasi**: Menghitung pengunjung unik dan tayangan halaman melalui endpoint `/api/v1/analytics/collect` tanpa cookie pihak ketiga.
- **Grafik Tren Kunjungan SVG**: Visualisasi tren pageviews dan pengunjung unik untuk rentang Hari Ini, 7 Hari, 30 Hari, dan Bulan Ini.
- **Halaman Terpopuler & Sumber Rujukan**: Identifikasi halaman paling sering dikunjungi serta kategori sumber trafik (`direct`, `search`, `social`, `referral`).
- **Distribusi Perangkat, Browser & OS**: Pemetaan perangkat desktop/mobile/tablet dan sistem operasi pengunjung.
- **Kunjungan Real-Time & Ekspor CSV**: Pantau pengunjung aktif saat ini dan unduh laporan trafik ke format CSV.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/analytics
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/analytics-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/analytics-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Analitik Web Mandiri.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
