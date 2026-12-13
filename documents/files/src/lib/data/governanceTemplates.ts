export interface GovernanceTemplate {
	id: string;
	key: 'renstra_sti' | 'kebijakan_keamanan_nda' | 'sop_bdrp' | 'spesifikasi_topologi';
	title: string;
	coverSubtitle: string;
	documentNumber: string;
	categorySlug: 'renstra-ti' | 'kebijakan-infosec' | 'sop-operasional';
	version: string;
	status: 'effective' | 'under_review' | 'draft';
	accessLevel: 'public' | 'internal' | 'restricted';
	authorDepartment: string;
	authorRole: string;
	authorName?: string;
	authorNpp?: string;
	approvedBy: string;
	approverRole: string;
	approverNip?: string;
	effectiveDate: string;
	reviewCycleMonths: number;
	tags: string[];
	content: string;
}

export const GOVERNANCE_TEMPLATES: GovernanceTemplate[] = [
	{
		id: 'tpl-renstra-2024-2029',
		key: 'renstra_sti',
		title: 'Rencana Strategis Sistem dan Teknologi Informasi (Renstra STI) 2024–2029',
		coverSubtitle: 'Cetak Biru Transformasi Digital Kampus Menuju Smart Nahdliyyin University yang Unggul dan Berdaya Saing Global',
		documentNumber: '01/UNU-PWT.14/RENSTRA/2024',
		categorySlug: 'renstra-ti',
		version: 'v1.0',
		status: 'effective',
		accessLevel: 'public',
		authorDepartment: 'UPTSI UNU Purwokerto',
		authorRole: 'Kepala UPTSI',
		authorName: 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.',
		authorNpp: '19890721 201707 1 035',
		approvedBy: 'Dr.Ir. Achmad Iqbal, M.Si',
		approverRole: 'Rektor Universitas Nahdlatul Ulama Purwokerto',
		approverNip: '19580331 202203 1 239',
		effectiveDate: '2024-09-02',
		reviewCycleMonths: 12,
		tags: ['Renstra', 'Smart Campus', 'Master Plan', 'Tata Kelola TI', 'Standar Mutu'],
		content: `
<h2>BAB I: PENDAHULUAN</h2>
<h3>1.1. Latar Belakang</h3>
<p>Dalam era Revolusi Industri 4.0 dan Society 5.0, pemanfaatan Sistem dan Teknologi Informasi (STI) bukan lagi sekadar alat bantu administratif, melainkan pilar strategis yang menggerakkan Tri Dharma Perguruan Tinggi di <strong>Universitas Nahdlatul Ulama Purwokerto (UNU Purwokerto)</strong>. Rencana Strategis STI (Renstra STI) periode 2024–2029 ini disusun sebagai arah kompas pengembangan infrastruktur, sistem akademik, keamanan siber, dan tata kelola digital secara berkesinambungan.</p>

<h3>1.2. Visi dan Misi Teknologi Informasi UNU Purwokerto</h3>
<p><strong>Visi STI UNU Purwokerto:</strong><br><em>"Mewujudkan ekosistem digital kampus cerdas (Smart Nahdliyyin Campus) yang andal, aman, terintegrasi, dan inklusif berlandaskan nilai-nilai luhur Ahlussunnah wal Jama'ah an-Nahdliyyah guna mendukung UNU Purwokerto menjadi universitas unggul di tingkat nasional dan berdaya saing global."</em></p>
<p><strong>Misi STI UNU Purwokerto:</strong></p>
<ol>
	<li>Menyediakan infrastruktur komputasi awan dan jaringan berkecepatan tinggi yang menjangkau seluruh kampus dengan rasio ketersediaan tinggi (High Availability).</li>
	<li>Mengembangkan dan mengintegrasikan seluruh sistem informasi akademik (SIAKAD), keuangan, kepegawaian, dan pelaporan PDDIKTI dalam satu arsitektur Single Sign-On (SSO).</li>
	<li>Menegakkan tata kelola keamanan siber berstandar nasional dan melindungi kerahasiaan data pribadi civitas akademika sesuai UU No. 27 Tahun 2022.</li>
	<li>Meningkatkan kapabilitas literasi digital dosen, tenaga kependidikan, dan mahasiswa dalam memanfaatkan ekosistem digital kampus.</li>
</ol>

<h2>BAB II: KONDISI EKSISTING DAN ANALISIS GAP</h2>
<p>Berdasarkan audit internal UPTSI tahun 2024, UNU Purwokerto mengoperasikan multi-kampus dengan tantangan integrasi data antara Kampus Karangklesem dan Kampus Winduaji. Sistem SIAKAD telah bermigrasi ke arsitektur berbasis cloud, namun masih memerlukan optimalisasi integrasi otomatisasi Feeder PDDIKTI, implementasi disaster recovery terpadu, dan standardisasi bandwidth minimal 1 Mbps per mahasiswa aktif untuk memenuhi standar keunggulan operasional perguruan tinggi.</p>

<h2>BAB III: 5 PILAR TRANSFORMASI DIGITAL KAMPUS</h2>
<table border="1" cellpadding="8" style="width:100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 15px;">
	<thead>
		<tr style="background-color: #f1f5f9;">
			<th style="text-align: left;">Pilar Strategis</th>
			<th style="text-align: left;">Fokus Implementasi</th>
			<th style="text-align: left;">Target Capaian 2029</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><strong>Pilar 1: Infrastruktur & Jaringan</strong></td>
			<td>Redundansi Multi-ISP, Fiber Optic Backbone, WiFi 6, dan Cloud Data Center</td>
			<td>Uptime Jaringan &ge; 99.7%, Rasio Bandwidth 1.2 Mbps/mahasiswa</td>
		</tr>
		<tr>
			<td><strong>Pilar 2: Sistem Terpadu (Single Sign-On)</strong></td>
			<td>Integrasi SIAKAD, CBT, SPMB, Keuangan, LMS, dan SIM Kepegawaian</td>
			<td>100% Layanan Akademik dalam 1 Akun SSO Nahdliyyin ID</td>
		</tr>
		<tr>
			<td><strong>Pilar 3: Keamanan Siber & Privasi Data</strong></td>
			<td>Kepatuhan ISO 27001, CSIRT Kampus, Enkripsi Database, dan 2FA</td>
			<td>Nol Insiden Kebocoran Data (Zero Data Breach), Backup 3-2-1</td>
		</tr>
		<tr>
			<td><strong>Pilar 4: Smart Learning & Big Data</strong></td>
			<td>LMS Interaktif, Hybrid Smart Classroom, dan Dashboard Analitik Rektorat</td>
			<td>100% Matakuliah Terintegrasi LMS, Dashboard Real-time</td>
		</tr>
		<tr>
			<td><strong>Pilar 5: Tata Kelola & Kebijakan TI</strong></td>
			<td>SOP Layanan, Service Desk SLA, Manajemen Aset, dan Standar Mutu Pendidikan Tinggi</td>
			<td>Skor Maturitas Tata Kelola TI &ge; Level 3.5 (Defined/Managed)</td>
		</tr>
	</tbody>
</table>

<h2>BAB IV: ROADMAP IMPLEMENTASI TAHUNAN (2024–2029)</h2>
<ul>
	<li><strong>Tahun 2024 (Konsolidasi & Penataan):</strong> Audit infrastruktur jaringan, penerapan sistem helpdesk tiket, perapihan dokumentasi SOP, dan deployment SSO Gateway.</li>
	<li><strong>Tahun 2025 (Integrasi Penuh):</strong> Otomatisasi sync PDDIKTI Feeder, integrasi payment gateway perbankan mitra untuk SPP, dan simulasi Disaster Recovery (BDRP).</li>
	<li><strong>Tahun 2026 (Penguatan Keamanan & Dashboard Eksekutif):</strong> Implementasi Web Application Firewall (WAF), segmentasi VLAN antargudang, dan executive portal Rektorat.</li>
	<li><strong>Tahun 2027 (Smart Campus & Hybrid Classroom):</strong> Penerapan Smart Classroom di fakultas unggulan, integrasi repositori digital perpustakaan, dan data lake analitik.</li>
	<li><strong>Tahun 2028–2029 (Ekosistem Cerdas & Reputasi Unggul):</strong> Pemanfaatan AI untuk deteksi dini retensi mahasiswa, sertifikasi ISO 27001, dan rujukan Smart Nahdliyyin Campus nasional.</li>
</ul>

<h2>BAB V: PENUTUP DAN PENGESAHAN</h2>
<p>Dokumen Rencana Strategis ini mengikat seluruh unit kerja, fakultas, lembaga, dan civitas akademika di lingkungan Universitas Nahdlatul Ulama Purwokerto sebagai acuan resmi penganggaran dan pengembangan teknologi informasi selama 5 (lima) tahun ke depan.</p>
`
	},
	{
		id: 'tpl-cybersecurity-nda',
		key: 'kebijakan_keamanan_nda',
		title: 'Kebijakan Keamanan Siber Kampus dan Pakta Integritas (NDA) Staf TI',
		coverSubtitle: 'Pedoman Keamanan Informasi, Manajemen Hak Akses Istimewa, dan Perlindungan Data Pribadi Civitas Akademika',
		documentNumber: '14/UNU-PWT.14/UM/2024',
		categorySlug: 'kebijakan-infosec',
		version: 'v1.0',
		status: 'effective',
		accessLevel: 'internal',
		authorDepartment: 'UPTSI UNU Purwokerto',
		authorRole: 'Koordinator Keamanan & Jaringan UPTSI',
		authorName: 'Ahmad Fauzi, S.Kom., M.Cs.',
		authorNpp: '19920315 201903 1 042',
		approvedBy: 'Dr.Ir. Achmad Iqbal, M.Si',
		approverRole: 'Rektor Universitas Nahdlatul Ulama Purwokerto',
		approverNip: '19580331 202203 1 239',
		effectiveDate: '2024-10-07',
		reviewCycleMonths: 12,
		tags: ['Keamanan Siber', 'Cybersecurity', 'NDA', 'UU PDP', 'Password Policy', 'Hak Akses'],
		content: `
<h2>PASAL 1: KETENTUAN UMUM DAN PRINSIP DASAR KEAMANAN</h2>
<p>Kebijakan ini disusun berdasarkan mandat Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Perlindungan Data Pribadi (UU PDP) serta standar keamanan ISO/IEC 27001. Seluruh aset informasi digital UNU Purwokerto wajib dilindungi berdasarkan prinsip <strong>CIA Triad</strong>:</p>
<ul>
	<li><strong>Confidentiality (Kerahasiaan):</strong> Memastikan informasi hanya dapat diakses oleh pihak yang sah dan memiliki hak otorisasi resmi.</li>
	<li><strong>Integrity (Keutuhan):</strong> Menjamin data akademik, nilai, dan keuangan kampus tidak dimanipulasi, diubah tanpa hak, atau dirusak oleh pihak manapun.</li>
	<li><strong>Availability (Ketersediaan):</strong> Memastikan server, basis data, dan jaringan selalu siap diakses saat dibutuhkan oleh civitas akademika.</li>
</ul>

<h2>PASAL 2: KEBIJAKAN KATA SANDI DAN AUTENTIKASI</h2>
<ol>
	<li>Setiap akun staf, dosen, dan mahasiswa wajib menggunakan kata sandi dengan panjang minimal <strong>12 karakter</strong> yang memadukan huruf besar, huruf kecil, angka, dan simbol unik.</li>
	<li>Dilarang keras menggunakan informasi pribadi yang mudah ditebak (seperti tanggal lahir, nama instansi, atau kombinasi berurutan "123456").</li>
	<li>Seluruh akun dengan hak akses istimewa (Admin SIAKAD, Database Administrator, Server Root/SSH, dan Feeder Dikti) <strong>wajib mengaktifkan Two-Factor Authentication (2FA/MFA)</strong> berbasis aplikasi authenticator resmi.</li>
	<li>Rotasi kata sandi wajib dilakukan minimal 180 hari sekali untuk akun staf dan pengelola basis data.</li>
</ol>

<h2>PASAL 3: PENGELOLAAN HAK AKSES ISTIMEWA (PRIVILEGED ACCESS)</h2>
<ol>
	<li>Hak akses server dan database diberikan atas dasar <em>Need-to-Know</em> dan <em>Least Privilege</em> (hanya wewenang minimum yang dibutuhkan untuk menuntaskan pekerjaan).</li>
	<li>Dilarang menggunakan akun bersama (<em>shared credential</em>). Setiap aktivitas teknis wajib terikat pada identitas pengguna tunggal untuk keperluan audit trail.</li>
	<li>Akses administratif jarak jauh (Remote SSH/RDP) hanya diizinkan melalui Virtual Private Network (VPN) resmi UPTSI yang terenkripsi dan terdaftar di firewall.</li>
</ol>

<h2>PASAL 4: PERLINDUNGAN DATA PRIBADI MAHASISWA DAN DOSEN</h2>
<p>Data pribadi yang dikelola oleh UNU Purwokerto (termasuk NIK, nomor induk mahasiswa, riwayat akademik, transkrip nilai, nomor kontak, dan data keuangan keluarga) diklasifikasikan sebagai <strong>Data Bersifat Rahasia (Confidential)</strong>. Staf, dosen, dan mitra dilarang keras mengunduh, mengekspor, menduplikasi, atau menyerahkan basis data kepada pihak ketiga tanpa persetujuan tertulis dari Rektorat.</p>

<h2>PASAL 5: PAKTA INTEGRITAS DAN NON-DISCLOSURE AGREEMENT (NDA)</h2>
<p>Seluruh staf teknis, pengembang software, teknisi jaringan, dan administrator sistem di lingkungan UPTSI UNU Purwokerto wajib menandatangani Pakta Integritas Kerahasiaan berikut di atas meterai Rp10.000:</p>

<blockquote style="border-left: 4px solid #10b981; padding: 12px 18px; margin: 15px 0; background-color: #f8fafc; font-style: normal;">
	<p><strong>SURAT PERNYATAAN PAKTA INTEGRITAS DAN KERAHASIAAN INFORMASI (NDA)</strong></p>
	<p>Yang bertanda tangan di bawah ini staf/administrator sistem UPTSI UNU Purwokerto menyatakan dengan penuh kesadaran dan tanggung jawab:</p>
	<ol>
		<li>Akan menjaga kerahasiaan seluruh kode sumber, kredensial server, data pribadi mahasiswa/dosen, serta konfigurasi jaringan UNU Purwokerto baik selama masa tugas maupun setelah masa tugas berakhir.</li>
		<li>Tidak akan memanfaatkan hak akses istimewa untuk kepentingan pribadi, komersial di luar dinas, maupun tindakan yang melanggar hukum Republik Indonesia.</li>
		<li>Segera melaporkan kepada Kepala UPTSI apabila mengetahui adanya celah keamanan atau indikasi insiden kebocoran data.</li>
		<li>Apabila terbukti melanggar pernyataan ini, bersedia dikenakan sanksi administratif berat, pemutusan hubungan kerja, dan penuntutan secara hukum sesuai UU ITE dan UU PDP yang berlaku.</li>
	</ol>
</blockquote>
`
	},
	{
		id: 'tpl-sop-bdrp',
		key: 'sop_bdrp',
		title: 'SOP Pencadangan Data dan Pemulihan Bencana (Backup & Disaster Recovery Plan - BDRP)',
		coverSubtitle: 'Prosedur Baku Perlindungan Data Kritis Kampus, Pemulihan Layanan Darurat, dan Simulasi Uji Petik Restore',
		documentNumber: '13/UNU-PWT.14/UM/2024',
		categorySlug: 'sop-operasional',
		version: 'v1.0',
		status: 'effective',
		accessLevel: 'internal',
		authorDepartment: 'UPTSI UNU Purwokerto',
		authorRole: 'Koordinator Infrastruktur & Server',
		authorName: 'Rian Hidayat, S.T.',
		authorNpp: '19900810 201801 1 038',
		approvedBy: 'Dr.Ir. Achmad Iqbal, M.Si',
		approverRole: 'Rektor Universitas Nahdlatul Ulama Purwokerto',
		approverNip: '19580331 202203 1 239',
		effectiveDate: '2024-11-11',
		reviewCycleMonths: 6,
		tags: ['SOP', 'BDRP', 'Backup', 'Disaster Recovery', 'RPO', 'RTO', 'SIAKAD'],
		content: `
<h2>1. TUJUAN DAN RUANG LINGKUP</h2>
<p>SOP ini dirancang untuk memastikan kelangsungan operasional sistem informasi penting di <strong>Universitas Nahdlatul Ulama Purwokerto</strong> dalam menghadapi insiden kegagalan perangkat keras, serangan siber (seperti ransomware), bencana alam, ataupun kesalahan manusia. Ruang lingkup prosedur ini mencakup seluruh basis data SIAKAD, berkas transkrip digital, modul ujian CBT, sistem keuangan, dan sistem informasi manajemen kepegawaian.</p>

<h2>2. TARGET KINERJA PEMULIHAN (RPO & RTO)</h2>
<table border="1" cellpadding="8" style="width:100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 15px;">
	<thead>
		<tr style="background-color: #f1f5f9;">
			<th style="text-align: left;">Kategori Sistem</th>
			<th style="text-align: left;">Sistem Terdampak</th>
			<th style="text-align: left;">Recovery Point Objective (RPO)</th>
			<th style="text-align: left;">Recovery Time Objective (RTO)</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><strong>Tier 1: Misi Kritis</strong></td>
			<td>Basis Data SIAKAD, Database Keuangan & Ujian CBT</td>
			<td>&le; 1 Jam (Maksimal kehilangan data 1 jam)</td>
			<td>&le; 4 Jam (Layanan aktif kembali dalam 4 jam)</td>
		</tr>
		<tr>
			<td><strong>Tier 2: Layanan Penunjang</strong></td>
			<td>Portal Berita/Web Institusi, LMS, Repository Perpustakaan</td>
			<td>&le; 24 Jam</td>
			<td>&le; 12 Jam</td>
		</tr>
		<tr>
			<td><strong>Tier 3: Arsip Statis</strong></td>
			<td>File Dokumen Ijazah Lama & Backup Lampau</td>
			<td>&le; 7 Hari</td>
			<td>&le; 48 Jam</td>
		</tr>
	</tbody>
</table>

<h2>3. METODE PENCADANGAN 3-2-1 STRATEGY</h2>
<p>Seluruh sistem produksi diwajibkan menerapkan kaidah cadangan industri <strong>3-2-1</strong>:</p>
<ul>
	<li><strong>3 Salinan Data:</strong> 1 data primer di production server dan minimal 2 salinan cadangan hasil backup terenkripsi.</li>
	<li><strong>2 Media Berbeda:</strong> Menggunakan penyimpanan lokal cepat (Fast NVMe NAS Lokal UPTSI) dan penyimpanan berbasis cloud objek (S3-Compatible Cloud Storage).</li>
	<li><strong>1 Salinan Terpisah Lokasi (Off-site):</strong> Penyimpanan cadangan di luar gedung pusat data kampus untuk mengantisipasi musibah kebakaran atau pemadaman total gedung.</li>
</ul>

<h2>4. JADWAL RUTIN PENCADANGAN (BACKUP SCHEDULE)</h2>
<ol>
	<li><strong>Pencadangan Basis Data Harian (Daily Incremental):</strong> Dijalankan otomatis oleh cronjob sistem setiap hari pukul <strong>01:00 WIB</strong> ke media penyimpanan cadangan lokal dan direplikasi ke cloud.</li>
	<li><strong>Pencadangan Penuh Mingguan (Weekly Full Backup):</strong> Dilakukan setiap hari <strong>Sabtu pukul 23:30 WIB</strong> mencakup seluruh dump SQL dan snapshot direktori media berkas upload.</li>
	<li><strong>Pencadangan Sebelum Rilis / Pembaruan (Pre-Deployment Snapshot):</strong> Wajib dibuat sesaat sebelum tim pengembang melakukan pembaruan kode versi baru ke server produksi.</li>
</ol>

<h2>5. TAHAP PEMULIHAN SISTEM SAAT BENCANA (DISASTER RECOVERY)</h2>
<ol>
	<li><strong>Deteksi & Deklarasi Darurat:</strong> Petugas monitoring NOC mendeteksi kegagalan server dan melaporkan status "Darurat BDRP" kepada Kepala UPTSI dalam waktu &le; 15 menit.</li>
	<li><strong>Pengalihan Lalu Lintas Jaringan (Failover):</strong> DNS dialihkan sementara ke halaman pemeliharaan (Maintenance Mode) untuk mencegah inkonsistensi transaksi baru.</li>
	<li><strong>Verifikasi Integritas File Backup:</strong> Memilih checkpoint backup terakhir yang bersih dari infeksi malware dan memverifikasi checksum SHA256 berkas.</li>
	<li><strong>Proses Restore ke Instance Siaga (Hot Standby):</strong> Melakukan injeksi dump data ke server cadangan dan menjalankan skrip migrasi skema jika diperlukan.</li>
	<li><strong>Uji Verifikasi Fungsional:</strong> Pengujian login, pembacaan data KRS, dan query transaksi krusial sebelum sistem dibuka kembali ke publik.</li>
	<li><strong>Pemberitahuan Publik:</strong> Penyampaian status normalisasi layanan kepada civitas akademika melalui kanal pengumuman resmi.</li>
</ol>

<h2>6. SIMULASI DAN UJI PETIK RESTORE (DISASTER DRILL)</h2>
<p>File backup yang tidak pernah diuji coba memiliki risiko kegagalan tinggi. Oleh karena itu, UPTSI UNU Purwokerto mewajibkan pelaksanaan <strong>Simulasi Pemulihan Bencana (Disaster Recovery Drill) minimal 1 (satu) kali setiap semester</strong> pada lingkungan staging terisolasi. Hasil uji coba wajib dituangkan dalam Berita Acara Uji Petik Pemulihan.</p>
`
	},
	{
		id: 'tpl-topologi-jaringan',
		key: 'spesifikasi_topologi',
		title: 'Spesifikasi Teknis dan Cetak Biru Arsitektur Jaringan Kampus Terpadu',
		coverSubtitle: 'Desain Topologi Core Network, Segmentasi VLAN, Alokasi IP Subnetting, dan Manajemen Bandwidth Layanan',
		documentNumber: '15/UNU-PWT.14/SPEK/2024',
		categorySlug: 'sop-operasional',
		version: 'v1.0',
		status: 'effective',
		accessLevel: 'internal',
		authorDepartment: 'UPTSI UNU Purwokerto',
		authorRole: 'Network Engineer & NOC Specialist',
		authorName: 'Bayu Pratama, S.Kom.',
		authorNpp: '19930420 202001 1 049',
		approvedBy: 'Dr.Ir. Achmad Iqbal, M.Si',
		approverRole: 'Rektor Universitas Nahdlatul Ulama Purwokerto',
		approverNip: '19580331 202203 1 239',
		effectiveDate: '2024-12-02',
		reviewCycleMonths: 12,
		tags: ['Jaringan', 'Topologi', 'VLAN', 'NOC', 'Subnet', 'Bandwidth', 'WiFi Kampus'],
		content: `
<h2>1. ARSITEKTUR HIERARKIS & CORE TOPOLOGI KAMPUS KARANGKLESEM</h2>
<p>Jaringan komputer Universitas Nahdlatul Ulama Purwokerto (Kampus Terpadu Karangklesem) dirancang dengan model hierarkis berkinerja tinggi guna menjamin skalabilitas, kemudahan pemecahan masalah, dan redundansi menyeluruh:</p>
<ul>
	<li><strong>Core Layer:</strong>
		<ul>
			<li><strong>RO CORE 1 (CITRA NET - Ro CORE UNU):</strong> Core Router MikroTik CCR1016-12S-1S+ (1U rackmount, 12 SFP, 1 SFP+ 10G, LCD, label fisik <code>Ro CORE UNU</code>) melayani terminasi antarmuka SFP2 (Upstream CITRA NET 700 Mbps Dedicated), SFP5 (Server Farm UPTSI), SFP3 (interkoneksi ke RO LT2), dan SFP1 (trunk link ke RO HS).</li>
			<li><strong>RO HS (RO HS UNU - Router Hotspot Utama):</strong> Gateway sentral distribusi layanan kampus menggunakan MikroTik Routerboard RB3011UiAS-RM (10 Port Gigabit, 1 SFP, LCD, label fisik <code>RO HS UNU</code>). Menerima dual-uplink dari RO CORE 1 (port SFP1) dan SW-HPE A (port eth7). Mengalirkan konektivitas ke Sarpras (eth9), Hotspot Gedung Utama (eth4, eth5, eth8), Jaringan Absensi Biometrik (eth6), dan CCTV Surveillance.</li>
			<li><strong>RO LT2:</strong> Router operasional melayani workstation Ruang Administrasi Lantai 2 terhubung ke RO CORE 1 via port SFP3.</li>
		</ul>
	</li>
	<li><strong>Distribution & Access Layer:</strong>
		<ul>
			<li><strong>SW-HPE A &amp; SW-POE LT1 (HPE OfficeConnect 1820 Rack):</strong> 2 Unit Switch 8 Port Gigabit di rak server UPTSI (satu unit berlabel kuning <code>SW-LT1-A</code> posisi U36 untuk distribusi lantai 1, dan satu unit posisi U37 sebagai Core Switch backbone terhubung ke Server Farm dan port eth7 RO HS).</li>
			<li><strong>SW SARPRAS RB3011:</strong> Switch/router distribusi area outdoor dan bengkel/sarpras, melayani AP Sarpras, AP Kantin, AP FST, rangkaian AP Gazebo 1 s.d. 4, dan AP Masjid Kampus.</li>
			<li><strong>SW REKTORAT:</strong> Switch HPE 1820 8G (PN: J9979A, SN: CN17GMV0JP, MAC: 38-10-F0-0C-38-20) melayani AP FAI 1 &amp; 2 dan administrasi rektorat.</li>
			<li><strong>SW-POE LT1, LT2, LT3:</strong> Switch Power-over-Ethernet Gigabit per lantai gedung utama untuk menyuplai AP LT1, AP LT2, AP LT3, dan diteruskan ke bridge AP 205 E menuju AP LT2 Kantor PC NU.</li>
			<li><strong>SW TP-LINK 5 PORT &amp; TENDA TEG1008D:</strong> Switch akses unmanaged Gigabit Ethernet berproteksi petir 4kV untuk segmen 2 set mesin presensi biometrik Solution X606-S dan workshop CCTV.</li>
		</ul>
	</li>
</ul>

<h2>2. KONEKTIVITAS INTERNET BACKBONE (CITRA NET DEDICATED)</h2>
<p>Konektivitas internet kampus Universitas Nahdlatul Ulama Purwokerto disuplai oleh penyedia jasa internet (ISP) serat optik (Fiber Optic) berkapasitas <strong>700 Mbps Simetris Dedicated 1:1</strong>:</p>
<ol>
	<li><strong>ISP Backbone Utama (CITRA NET - PT Jembatan Citra Nusantara):</strong> Kapasitas 700 Mbps Dedicated 1:1 simetris, terminasi via port SFP2 pada RO CORE 1 (MikroTik CCR1016-12S-1S+), melayani seluruh lalu lintas portal akademik, SIAKAD, CBT, Feeder Dikti, administrasi universitas, dan hotspot civitas kampus.</li>
	<li><strong>Manajemen Alokasi &amp; Bandwidth Limiter (QoS):</strong> Manajemen bandwidth terpusat pada gateway RO HS (MikroTik RB3011UiAS-RM) menggunakan antrean cerdas (Hierarchical Token Bucket - HTB) dan pemisahan prioritas untuk server institusi, presensi fingerprint, perkantoran rektorat, dan pengguna hotspot mahasiswa.</li>
</ol>

<h2>3. SKEMA SEGMENTASI VLAN DAN SUBNETTING IP (IPAM RESMI)</h2>
<table border="1" cellpadding="8" style="width:100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 15px;">
	<thead>
		<tr style="background-color: #f1f5f9;">
			<th style="text-align: left;">VLAN ID</th>
			<th style="text-align: left;">Nama Jaringan</th>
			<th style="text-align: left;">Subnet IP (CIDR)</th>
			<th style="text-align: left;">Antarmuka / Jalur Fisik</th>
			<th style="text-align: left;">Peruntukan & Kebijakan Akses</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><strong>VLAN 10</strong></td>
			<td>HOTSPOT-UNU</td>
			<td>10.10.0.0/21</td>
			<td>RO HS (eth4, eth5, eth8) &rarr; SW-POE LT1-3</td>
			<td>Hotspot Civitas & Tamu (Captive Portal Login Mahasiswa/Dosen)</td>
		</tr>
		<tr>
			<td><strong>VLAN 20</strong></td>
			<td>ADM-REKTORAT</td>
			<td>192.168.20.0/24</td>
			<td>RO LT2 (sfp3) &amp; SW REKTORAT</td>
			<td>Ruang Administrasi LT2, Kantor PC NU Banyumas, dan Ruang Rektorat</td>
		</tr>
		<tr>
			<td><strong>VLAN 40</strong></td>
			<td>ABSENSI-FINGER</td>
			<td>192.168.4.0/24</td>
			<td>RO HS (eth6) &rarr; SW-HPE A &rarr; SW TP-LINK</td>
			<td>2 Set Mesin Presensi Biometrik Wajah &amp; Sidik Jari Solution X606-S (Unit 1 &amp; Unit 2, Subnet Terisolasi)</td>
		</tr>
		<tr>
			<td><strong>VLAN 99</strong></td>
			<td>SERVER-DC</td>
			<td>10.0.1.0/24</td>
			<td>RO CORE 1 (sfp5) &amp; SW-HPE A</td>
			<td>Server Farm Portal Kampus, SIAKAD, CBT, Database UPTSI</td>
		</tr>
		<tr>
			<td><strong>VLAN 114</strong></td>
			<td>CCTV-SURVEILLANCE</td>
			<td>192.168.114.0/24</td>
			<td>RO HS &rarr; Link 114-CCTV via AP HS</td>
			<td>Jalur IP Camera CCTV Pengawasan Keamanan Kampus Karangklesem</td>
		</tr>
	</tbody>
</table>

<h2>4. TOPOLOGI DISTRIBUSI ACCESS POINT (WIFI CIVITAS)</h2>
<p>Sebaran titik pemancar nirkabel (Access Point) menggunakan standar perangkat <strong>Ruijie Reyee RG-RAP2260(G) Wi-Fi 6 (AX1800 Dual Band)</strong> untuk indoor dan <strong>RG-RAP6202(G)</strong> untuk area outdoor:</p>
<ul>
	<li><strong>Klaster Sarpras & Area Outdoor (SW SARPRAS RB3011 via eth9 RO HS):</strong>
		Melayani AP Sarpras, AP Kantin (daisy-chain ke AP FST), AP Gazebo 1 (daisy-chain ke AP Gazebo 3 lalu AP Masjid), dan AP Gazebo 2 (daisy-chain ke AP Gazebo 4).
	</li>
	<li><strong>Klaster Gedung Utama & PC NU (HOTSPOT-UNU via eth4, eth5, eth8 RO HS):</strong>
		Melayani SW-POE LT1 (AP LT1 dan AP LT1 Rektorat &rarr; SW Rektorat &rarr; AP FAI 1 & 2), SW-POE LT2 (AP LT2 dan bridge AP 205 E &rarr; AP LT2 Kantor PC NU), serta SW-POE LT3 (AP LT3 ruang perkuliahan).
	</li>
</ul>

<h2>5. DAFTAR INVENTARIS PERANGKAT KERAS & ALOKASI RAK SERVER</h2>
<p>Berikut adalah tabel resmi inventaris perangkat keras jaringan, server institusi, dan unit pencatu daya yang terpasang di ruang server / data center UPTSI UNU Purwokerto:</p>
<table border="1" cellpadding="8" style="width:100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 15px;">
	<thead>
		<tr style="background-color: #f1f5f9;">
			<th style="width: 5%; text-align: center;">No</th>
			<th style="width: 25%; text-align: left;">Nama Aset</th>
			<th style="width: 45%; text-align: left;">Keterangan / Spesifikasi</th>
			<th style="width: 25%; text-align: left;">Lokasi / Posisi Rak</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td style="text-align: center; font-weight: bold;">1</td>
			<td><strong>Tenda TEG1008D</strong></td>
			<td>Switch unmanaged 8 Port Gigabit Ethernet, proteksi petir 4kV, casing metal</td>
			<td>Workshop Sarpras &amp; IP Surveillance</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">3</td>
			<td><strong>Ruijie Reyee RG-RAP2260(G)</strong></td>
			<td>Access Point Wi-Fi 6 (AX1800), Dual Band, 2 Port Gigabit Ethernet, Cloud Management</td>
			<td>Titik Sebar Access Point Gedung Utama &amp; Fakultas</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">4</td>
			<td><strong>HPE 1820 8G Switch (Box)</strong></td>
			<td>Switch 8-Port Gigabit; PN: J9979A, SN: CN17GMV0JP, MAC: 38-10-F0-0C-38-20</td>
			<td>Ruang UPTSI (Spare / Box Unit)</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">5</td>
			<td><strong>HPE OfficeConnect 1820 (Rack)</strong></td>
			<td>2 Unit Switch 8 Port Gigabit di rak server (satu unit berlabel <strong>SW-LT1-A</strong> posisi U36, satu unit Core/Distribution posisi U37)</td>
			<td>Rak Server UPTSI (Posisi U36 &amp; U37)</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">6</td>
			<td><strong>MikroTik CCR1016-12S-1S+</strong></td>
			<td>Core Router 1U rackmount, 12 SFP, 1 SFP+ (10G), LCD (Label Fisik: <strong>Ro CORE UNU</strong>)</td>
			<td>Rak Server UPTSI (Posisi U35)</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">7</td>
			<td><strong>MikroTik RB3011UiAS-RM</strong></td>
			<td>Routerboard 1U rackmount, 10 Port Gigabit, 1 SFP, LCD (Label Fisik: <strong>RO HS UNU</strong>)</td>
			<td>Rak Server UPTSI (Posisi U30–U31)</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">8</td>
			<td><strong>HPE ProLiant DL20 Gen10</strong></td>
			<td>Server 1U rackmount (posisi rak U28–U29), redundant power supply, manajemen iLO</td>
			<td>Rak Server UPTSI (Posisi Rak U28–U29)</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">9</td>
			<td><strong>HPE ProLiant DL160 Gen10</strong></td>
			<td>Server 1U rackmount, HDD SAS 2 TB 7.2K, port iLO depan (posisi rak U26–U27)</td>
			<td>Rak Server UPTSI (Posisi Rak U26–U27)</td>
		</tr>
		<tr>
			<td style="text-align: center; font-weight: bold;">10</td>
			<td><strong>Matsunaga SVC-5000VA</strong></td>
			<td>Stabilizer / AVR 5000 VA (5 kVA) tipe lantai beroda, fitur soft start, meter analog voltase</td>
			<td>Ruang Server UPTSI (Power Room)</td>
		</tr>
	</tbody>
</table>

<h2>6. STANDAR KEANDALAN DAN TINGKAT LAYANAN KAMPUS</h2>
<p>Arsitektur jaringan kampus UNU Purwokerto memenuhi standar BAN-PT dan LAM-INFOKOM, dengan ketentuan rasio bandwidth minimal <strong>&ge; 100 kbps per mahasiswa terdaftar</strong> (saat ini terpasang 700 Mbps untuk 3.500 mahasiswa = 204.8 kbps/mahasiswa) serta ketersediaan SLA uptime jaringan institusi rata-rata &ge; 99.5% per tahun akademik.</p>
`
	}
];
