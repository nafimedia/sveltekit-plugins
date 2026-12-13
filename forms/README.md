# Form Builder & Survei - Plugin Add-on untuk SvelteKit SaaS

Pembuat formulir kustom, kuesioner survei, dan pengumpulan tanggapan publik mandiri.

---

## Spesifikasi Plugin
- **Slug**: `forms`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/forms`
- **Total Berkas**: 15 berkas
- **Icon**: `ClipboardList`

---

## Fitur Utama
- **Perancang Formulir Drag-and-Drop**: Susun pertanyaan kuesioner dengan 10 tipe input (teks pendek, paragraf, pilihan ganda, kotak centang, dropdown, rating bintang, tanggal, waktu, angka, email).
- **Halaman Publik Mandiri (`/f/[slug]`)**: Bagikan tautan publik siap isi lengkap tema responsif, batas kuota respons, dan halaman terima kasih/redirect kustom.
- **Analitik & Rekap Tanggapan**: Grafik ringkasan per pertanyaan serta tabel jawaban individual yang mudah ditinjau.
- **Ekspor CSV Instan**: Unduh seluruh tanggapan formulir ke file spreadsheet siap olah dengan sanitasi formula.
- **Notifikasi Email Otomatis**: Pemberitahuan langsung ke admin setiap kali ada tanggapan baru masuk.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/forms
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/forms-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/forms-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Form Builder & Survei.

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
