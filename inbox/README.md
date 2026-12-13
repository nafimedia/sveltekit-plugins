# Kotak Pesan Masuk (Leads) - Plugin Add-on untuk SvelteKit SaaS

Pusat pengelolaan formulir kontak publik, pesan kerja sama, dan pertanyaan pengunjung.

---

## Spesifikasi Plugin
- **Slug**: `inbox`
- **Versi**: `v1.0.0`
- **Rute Utama**: `/inbox`
- **Total Berkas**: 4 berkas
- **Icon**: `Inbox`

---

## Fitur Utama
- **Endpoint Formulir Kontak Publik (`/api/v1/contact`)**: Menerima pesan pertanyaan dan prospek bisnis dari landing page dengan rate-limit dan proteksi spam.
- **Alur Status Tindak Lanjut**:Kelola status pesan masuk (`new`, `read`, `replied`, `archived`, `spam`) beserta catatan internal admin.
- **Notifikasi Real-Time ke Admin**: Setiap pesan kontak baru otomatis memicu notifikasi ke administrator tenant aktif.
- **Isolasi Multi-Tenant Penuh**: Seluruh rekaman leads terpisah aman per organisasi (`tenant_id`).

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/inbox
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/inbox-v1.0.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/inbox-v1.0.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Kotak Pesan Masuk (Leads).

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
