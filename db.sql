-- =============================================================
-- Skema Database E-Raport & Career Bridge ULTIMATE EDITION
-- =============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- Tabel Master
DROP TABLE IF EXISTS `sekolah`;
DROP TABLE IF EXISTS `tahun_ajaran`;
DROP TABLE IF EXISTS `jurusan`;
DROP TABLE IF EXISTS `kelas`;
DROP TABLE IF EXISTS `pengguna`;

-- Tabel Pengguna Detail
DROP TABLE IF EXISTS `guru`;
DROP TABLE IF EXISTS `siswa`;
DROP TABLE IF EXISTS `wali_murid`;

-- Tabel Akademik
DROP TABLE IF EXISTS `mata_pelajaran`;
DROP TABLE IF EXISTS `kurikulum_mapel`; -- Relasi Mapel ke Kelas
DROP TABLE IF EXISTS `nilai`;
DROP TABLE IF EXISTS `absensi`;

-- Tabel Karir & CV (Integrasi Kerja)
DROP TABLE IF EXISTS `pkl_magang`;
DROP TABLE IF EXISTS `prestasi`;
DROP TABLE IF EXISTS `ekstrakurikuler_siswa`;
DROP TABLE IF EXISTS `ekstrakurikuler`;
DROP TABLE IF EXISTS `pelanggaran_siswa`; -- Untuk catatan perilaku di CV
DROP TABLE IF EXISTS `cv_templates`;
DROP TABLE IF EXISTS `cv_keahlian`;
DROP TABLE IF EXISTS `cv_pengalaman_tambahan`;

-- Tabel Sistem
DROP TABLE IF EXISTS `audit_log`;
DROP TABLE IF EXISTS `verifikasi_dokumen`; -- Untuk validasi QR Code

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================
-- 1. INFRASTRUKTUR SEKOLAH
-- =============================================

CREATE TABLE `sekolah` (
  `id_sekolah` INT AUTO_INCREMENT PRIMARY KEY,
  `npsn` VARCHAR(20) UNIQUE NOT NULL,
  `nama_sekolah` VARCHAR(255) NOT NULL,
  `alamat` TEXT,
  `telepon` VARCHAR(20),
  `email` VARCHAR(100),
  `website` VARCHAR(100),
  `kepala_sekolah` VARCHAR(255),
  `nip_kepala_sekolah` VARCHAR(50),
  `logo_path` VARCHAR(255),
  `tanda_tangan_digital` VARCHAR(255) -- Path file gambar TTD
);

CREATE TABLE `tahun_ajaran` (
  `id_tahun` INT AUTO_INCREMENT PRIMARY KEY,
  `tahun` VARCHAR(20) NOT NULL, -- Contoh: 2024/2025
  `semester` ENUM('Ganjil', 'Genap') NOT NULL,
  `status_aktif` BOOLEAN DEFAULT FALSE -- Hanya satu yang aktif
);

CREATE TABLE `jurusan` (
  `id_jurusan` INT AUTO_INCREMENT PRIMARY KEY,
  `kode_jurusan` VARCHAR(10) UNIQUE,
  `nama_jurusan` VARCHAR(255) NOT NULL,
  `kaprog` VARCHAR(255) -- Kepala Program Keahlian
);

CREATE TABLE `kelas` (
  `id_kelas` INT AUTO_INCREMENT PRIMARY KEY,
  `id_jurusan` INT,
  `nama_kelas` VARCHAR(50) NOT NULL,
  `tingkat` ENUM('10', '11', '12', '13') NOT NULL,
  FOREIGN KEY (`id_jurusan`) REFERENCES `jurusan`(`id_jurusan`) ON DELETE CASCADE
);

-- =============================================
-- 2. SISTEM PENGGUNA (AUTH)
-- =============================================

CREATE TABLE `pengguna` (
  `id_pengguna` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(100) UNIQUE NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'guru', 'siswa', 'ortu', 'pimpinan') NOT NULL,
  `email` VARCHAR(100),
  `foto` VARCHAR(255) DEFAULT 'default.png',
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE `guru` (
  `id_guru` INT AUTO_INCREMENT PRIMARY KEY,
  `id_pengguna` INT UNIQUE,
  `nip` VARCHAR(50) UNIQUE,
  `nama_guru` VARCHAR(255) NOT NULL,
  `id_kelas_wali` INT DEFAULT NULL, -- Relasi jika dia Wali Kelas
  FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna`(`id_pengguna`) ON DELETE CASCADE,
  FOREIGN KEY (`id_kelas_wali`) REFERENCES `kelas`(`id_kelas`) ON DELETE SET NULL
);

CREATE TABLE `siswa` (
  `id_siswa` INT AUTO_INCREMENT PRIMARY KEY,
  `id_pengguna` INT UNIQUE,
  `nisn` VARCHAR(20) UNIQUE NOT NULL,
  `nama_lengkap` VARCHAR(255) NOT NULL,
  `id_kelas` INT,
  `id_jurusan` INT,
  `status_siswa` ENUM('Aktif', 'Lulus', 'Pindah', 'DO') DEFAULT 'Aktif',
  `qr_code_id` VARCHAR(100) UNIQUE, -- Untuk verifikasi rapor/CV
  FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna`(`id_pengguna`),
  FOREIGN KEY (`id_kelas`) REFERENCES `kelas`(`id_kelas`),
  FOREIGN KEY (`id_jurusan`) REFERENCES `jurusan`(`id_jurusan`)
);

-- =============================================
-- 3. AKADEMIK & PENILAIAN
-- =============================================

CREATE TABLE `mata_pelajaran` (
  `id_mapel` INT AUTO_INCREMENT PRIMARY KEY,
  `kode_mapel` VARCHAR(20) UNIQUE,
  `nama_mapel` VARCHAR(255) NOT NULL,
  `kategori` ENUM('Muatan Nasional', 'Muatan Kewilayahan', 'C1 Dasar Bidang', 'C2 Dasar Program', 'C3 Kompetensi Keahlian'),
  `kkm` INT DEFAULT 75,
  `id_guru` INT,
  FOREIGN KEY (`id_guru`) REFERENCES `guru`(`id_guru`) ON DELETE SET NULL
);

CREATE TABLE `nilai` (
  `id_nilai` INT AUTO_INCREMENT PRIMARY KEY,
  `id_siswa` INT,
  `id_mapel` INT,
  `id_guru` INT, -- Guru yang input
  `id_tahun` INT,
  `tp1` INT DEFAULT 0, -- Tujuan Pembelajaran 1
  `tp2` INT DEFAULT 0,
  `nilai_pengetahuan` INT DEFAULT 0,
  `nilai_keterampilan` INT DEFAULT 0,
  `nilai_akhir` INT DEFAULT 0,
  `nilai_akhir_sumatif` INT,
  `semester` INT,
  `deskripsi_kemajuan` TEXT,
  `last_updated` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_siswa`) REFERENCES `siswa`(`id_siswa`),
  FOREIGN KEY (`id_mapel`) REFERENCES `mata_pelajaran`(`id_mapel`),
  FOREIGN KEY (`id_tahun`) REFERENCES `tahun_ajaran`(`id_tahun`)
);

-- =============================================
-- 4. MODUL KARIR & CV (JEMBATAN KERJA)
-- =============================================

CREATE TABLE `pkl_magang` (
  `id_pkl` INT AUTO_INCREMENT PRIMARY KEY,
  `id_siswa` INT,
  `nama_perusahaan` VARCHAR(255),
  `divisi` VARCHAR(100),
  `durasi_bulan` INT,
  `nilai_pembimbing_industri` INT,
  `sertifikat_path` VARCHAR(255),
  `deskripsi_pekerjaan` TEXT,
  FOREIGN KEY (`id_siswa`) REFERENCES `siswa`(`id_siswa`)
);

CREATE TABLE `prestasi` (
  `id_prestasi` INT AUTO_INCREMENT PRIMARY KEY,
  `id_siswa` INT,
  `nama_prestasi` VARCHAR(255),
  `tingkat` ENUM('Sekolah', 'Kabupaten', 'Provinsi', 'Nasional', 'Internasional'),
  `tahun` INT,
  `sertifikat_img` VARCHAR(255),
  FOREIGN KEY (`id_siswa`) REFERENCES `siswa`(`id_siswa`)
);

CREATE TABLE `cv_keahlian` (
  `id_keahlian` INT AUTO_INCREMENT PRIMARY KEY,
  `id_siswa` INT,
  `nama_skill` VARCHAR(100),
  `kategori` ENUM('Technical', 'Soft Skill', 'Language'),
  `level_persentase` INT DEFAULT 0, -- 0-100
  FOREIGN KEY (`id_siswa`) REFERENCES `siswa`(`id_siswa`)
);

-- =============================================
-- 5. VALIDASI & LOG SISTEM
-- =============================================

CREATE TABLE `verifikasi_dokumen` (
  `id_verifikasi` INT AUTO_INCREMENT PRIMARY KEY,
  `kode_unik` VARCHAR(100) UNIQUE, -- Yang ada di QR Code
  `id_siswa` INT,
  `jenis_dokumen` ENUM('Rapor', 'CV', 'Sertifikat'),
  `tgl_generate` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_siswa`) REFERENCES `siswa`(`id_siswa`)
);

CREATE TABLE `audit_log` (
  `id_log` INT AUTO_INCREMENT PRIMARY KEY,
  `id_pengguna` INT,
  `action` VARCHAR(255), -- Contoh: "Update Nilai Matematika Andi"
  `ip_address` VARCHAR(50),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna`(`id_pengguna`)
);

-- =============================================
-- 6. STORED PROCEDURES UNTUK OTOMASI CV
-- =============================================

DELIMITER $$

-- Prosedur: Ambil Data Lengkap untuk CV Generator
CREATE PROCEDURE `GenerateDataCVSiswa`(IN p_id_siswa INT)
BEGIN
    -- 1. Info Pribadi & Pendidikan
    SELECT s.nama_lengkap, s.nisn, j.nama_jurusan, k.nama_kelas, sch.nama_sekolah, sch.alamat as alamat_sekolah
    FROM siswa s
    JOIN jurusan j ON s.id_jurusan = j.id_jurusan
    JOIN kelas k ON s.id_kelas = k.id_kelas
    JOIN sekolah sch ON s.id_sekolah = sch.id_sekolah
    WHERE s.id_siswa = p_id_siswa;

    -- 2. Skill Berbasis Nilai Mapel Kejuruan (Auto-Generated Skills)
    SELECT mp.nama_mapel, n.nilai_akhir_sumatif
    FROM nilai n
    JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel
    WHERE n.id_siswa = p_id_siswa AND mp.kategori = 'C3 Kompetensi Keahlian' AND n.nilai_akhir_sumatif >= 85;

    -- 3. Pengalaman Magang/PKL
    SELECT nama_perusahaan, divisi, durasi_bulan, deskripsi_pekerjaan
    FROM pkl_magang
    WHERE id_siswa = p_id_siswa;

    -- 4. Prestasi
    SELECT nama_prestasi, tingkat, tahun
    FROM prestasi
    WHERE id_siswa = p_id_siswa;
END$$

DELIMITER ;