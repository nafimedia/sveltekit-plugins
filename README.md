# SvelteKit SaaS Official Plugins Hub (`v1.0.0`)

Repositori resmi bundel plugin add-on modular untuk arsitektur **SvelteKit Enterprise SaaS**.

## Daftar Plugin Tersedia (`v1.0.0`)

| Slug | Nama Modul | Rute | Arsip Rilis (`v1.0.0`) |
| :--- | :--- | :--- | :--- |
| `forms` | Form Builder & Survei | `/forms` & `/f/[slug]` | `forms-v1.0.0.zip` |
| `analytics` | Analitik Web Mandiri (Zero Cookie) | `/analytics` | `analytics-v1.0.0.zip` |
| `inbox` | Kotak Pesan Masuk (Leads) | `/inbox` | `inbox-v1.0.0.zip` |
| `newsletter` | Pelanggan & Buletin | `/newsletter` | `newsletter-v1.0.0.zip` |

## Cara Instalasi

### 1. Lewat Antarmuka Web (**1-Click Install**)
Buka **Pengaturan Sistem → Plugin Manager → Tab "Plugin Store (GitHub)"**, lalu klik **Pasang (1-Click)** pada plugin yang diinginkan.

### 2. Lewat CLI
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/forms-v1.0.0.zip
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/analytics-v1.0.0.zip
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/inbox-v1.0.0.zip
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekit-plugins/releases/download/v1.0.0/newsletter-v1.0.0.zip
```
