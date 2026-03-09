const pool = require('../config/database');
const { calculateIPK, extractSkillsFromGrades, calculateAttendancePercentage, formatDateIndonesian } = require('../utils/data-utils');
const { generateRaporPDF } = require('../utils/pdf-generator');
const path = require('path');
const fs = require('fs');

// Get student dashboard
async function getDashboard(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;
    
    // Get student info (Corrected: siswa.id_siswa)
    const [studentData] = await pool.query(
      'SELECT s.*, k.nama_kelas, j.nama_jurusan FROM siswa s LEFT JOIN kelas k ON s.id_kelas = k.id_kelas LEFT JOIN jurusan j ON s.id_jurusan = j.id_jurusan WHERE s.id_siswa = ?',
      [siswaId]
    );

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }

    const student = studentData[0];

    // Get student grades (Corrected: joins and column names)
    const [gradesData] = await pool.query(
      `SELECT n.nilai_akhir_sumatif, n.deskripsi_kemajuan, mp.nama_mapel 
       FROM nilai n 
       JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel 
       WHERE n.id_siswa = ? 
       ORDER BY mp.nama_mapel`,
      [siswaId]
    );

    // Calculate average grade (simple replacement for IPK)
    let averageGrade = 0;
    if (gradesData.length > 0) {
      const total = gradesData.reduce((sum, grade) => sum + (grade.nilai_akhir_sumatif || 0), 0);
      averageGrade = (total / gradesData.length).toFixed(2);
    }

    // Check if CV-related data exists (using pkl_magang as an indicator)
    const [cvCheckData] = await pool.query(
      'SELECT id_pkl FROM pkl_magang WHERE id_siswa = ? LIMIT 1',
      [siswaId]
    );

    // NOTE: Attendance and Extracurricular queries removed as tables are not defined in the provided db.sql
    // Default values are provided below.
    const attendance = {
        total_days: 0,
        absence_days: 0,
        percentage: 100
    };

    res.render('student/dashboard', {
      title: 'Dashboard Siswa',
      student,
      grades: gradesData,
      ipk: averageGrade, // Using simple average
      attendance: attendance.percentage,
      attendance_days: attendance.absence_days,
      extracurricular: [], // Using empty array as placeholder
      cv_created: cvCheckData.length > 0,
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getDashboard:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// Get student grades detail
// Get student grades detail
async function getGradesDetail(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;
    const semester = req.query.semester || 1; 

    const [studentData] = await pool.query('SELECT * FROM siswa WHERE id_siswa = ?', [siswaId]);

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }

    const student = studentData[0];

    const [gradesData] = await pool.query(
      `SELECT n.nilai_akhir_sumatif, n.deskripsi_kemajuan, mp.nama_mapel, g.nama_guru
       FROM nilai n 
       JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel
       LEFT JOIN guru g ON n.id_guru = g.id_guru
       WHERE n.id_siswa = ? 
       ORDER BY mp.nama_mapel`,
      [siswaId]
    );

    const [allStudentsGrades] = await pool.query(
      `SELECT s.id_siswa, AVG(n.nilai_akhir_sumatif) as avg_grade
       FROM siswa s
       LEFT JOIN nilai n ON s.id_siswa = n.id_siswa
       WHERE s.id_kelas = ?
       GROUP BY s.id_siswa
       ORDER BY avg_grade DESC`,
      [student.id_kelas]
    );

    const studentRank = allStudentsGrades.findIndex(s => s.id_siswa === siswaId) + 1;
    
    let averageGrade = 0;
    if (gradesData.length > 0) {
      const total = gradesData.reduce((sum, grade) => sum + (grade.nilai_akhir_sumatif || 0), 0);
      averageGrade = (total / gradesData.length).toFixed(2);
    }

    // --- PERBAIKAN DI SINI ---
    // Nama file harus 'student/grades' sesuai folder dan nama file di VS Code kamu
    res.render('student/grades', { 
      title: 'Detail Nilai',
      student,
      grades: gradesData,
      ipk: averageGrade,
      semester: semester,
      rank: studentRank,
      totalStudents: allStudentsGrades.length,
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getGradesDetail:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}
// Get rapor (report card)
async function getRapor(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // Get student info
    const [studentData] = await pool.query('SELECT * FROM siswa WHERE id_siswa = ?', [siswaId]);

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }

    const student = studentData[0];

    // Get all grades
    const [gradesData] = await pool.query(
      `SELECT n.nilai_akhir_sumatif, n.deskripsi_kemajuan, mp.nama_mapel, ta.tahun, ta.semester 
       FROM nilai n 
       JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel
       JOIN tahun_ajaran ta ON n.id_tahun = ta.id_tahun
       WHERE n.id_siswa = ?
       ORDER BY ta.tahun, ta.semester, mp.nama_mapel`,
      [siswaId]
    );

    let averageGrade = 0;
    if (gradesData.length > 0) {
      const total = gradesData.reduce((sum, grade) => sum + (grade.nilai_akhir_sumatif || 0), 0);
      averageGrade = (total / gradesData.length).toFixed(2);
    }

    res.render('student/rapor', {
      title: 'Rapor Digital',
      student,
      grades: gradesData,
      ipk: averageGrade,
      attendance: 0, // Placeholder, as absensi table is not defined
      extracurricular: [], // Using empty array as placeholder
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getRapor:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// ... (other functions remain the same)

// Get student academic info
async function getAcademicInfo(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // Get student info with class and major
    const [studentData] = await pool.query(
      `SELECT s.*, k.nama_kelas, j.nama_jurusan 
       FROM siswa s 
       LEFT JOIN kelas k ON s.id_kelas = k.id_kelas 
       LEFT JOIN jurusan j ON s.id_jurusan = j.id_jurusan 
       WHERE s.id_siswa = ?`,
      [siswaId]
    );

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }

    const student = studentData[0];

    // Get grades to calculate average/IPK
    const [gradesData] = await pool.query(
      `SELECT n.nilai_akhir_sumatif, mp.nama_mapel 
       FROM nilai n 
       JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel 
       WHERE n.id_siswa = ?`,
      [siswaId]
    );

    let averageGrade = 0;
    if (gradesData.length > 0) {
      const total = gradesData.reduce((sum, grade) => sum + (grade.nilai_akhir_sumatif || 0), 0);
      averageGrade = (total / gradesData.length).toFixed(2);
    }

    res.render('student/academic-info', {
      title: 'Informasi Akademik',
      student,
      ipk: averageGrade,
      attendance: 98, // Placeholder
      currentPage: 'academic-info',
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getAcademicInfo:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// Get student portofolio
async function getPortofolio(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // Get student info
    const [studentData] = await pool.query(
      `SELECT s.*, k.nama_kelas, j.nama_jurusan 
       FROM siswa s 
       LEFT JOIN kelas k ON s.id_kelas = k.id_kelas 
       LEFT JOIN jurusan j ON s.id_jurusan = j.id_jurusan 
       WHERE s.id_siswa = ?`,
      [siswaId]
    );

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }

    const student = studentData[0];

    res.render('student/portofolio', {
      title: 'Portofolio',
      student,
      currentPage: 'portofolio',
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getPortofolio:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// Get student download rapor page
async function getDownloadRaporPage(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // Get student info
    const [studentData] = await pool.query(
      `SELECT s.*, k.nama_kelas, j.nama_jurusan 
       FROM siswa s 
       LEFT JOIN kelas k ON s.id_kelas = k.id_kelas 
       LEFT JOIN jurusan j ON s.id_jurusan = j.id_jurusan 
       WHERE s.id_siswa = ?`,
      [siswaId]
    );

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }

    const student = studentData[0];

    // Get grades count
    const [gradesCount] = await pool.query(
      'SELECT COUNT(id_nilai) as total FROM nilai WHERE id_siswa = ?',
      [siswaId]
    );

    res.render('student/unduh-rapor', {
      title: 'Unduh Rapor',
      student,
      gradesTotal: gradesCount[0].total,
      currentPage: 'rapor-download',
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getDownloadRaporPage:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// Download Rapor PDF
async function downloadRaporPDF(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // 1. Fetch student data
    const [studentRows] = await pool.query('SELECT * FROM siswa WHERE id_siswa = ?', [siswaId]);
    if (studentRows.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }
    const student = studentRows[0];

    // 2. Fetch grades data
    const [gradesRows] = await pool.query(
      `SELECT
         mp.nama_mapel AS nama_mata_pelajaran,
         mp.kkm,
         n.nilai_akhir_sumatif AS nilai_pengetahuan,
         CASE
           WHEN n.nilai_akhir_sumatif >= 90 THEN 'A'
           WHEN n.nilai_akhir_sumatif >= 80 THEN 'B'
           WHEN n.nilai_akhir_sumatif >= 70 THEN 'C'
           ELSE 'D'
         END AS predikat
       FROM nilai n
       JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel
       WHERE n.id_siswa = ?
       ORDER BY mp.nama_mapel`,
      [siswaId]
    );

    if (gradesRows.length === 0) {
        return res.status(404).send('Data nilai tidak ditemukan untuk siswa ini.');
    }

    // 3. Define temporary file path
    const outputPath = path.join(tempDir, '..', 'tmp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    const outputPathFinal = path.join(tempDir, `rapor-${student.nama_lengkap.replace(/\s+/g, '_')}-${Date.now()}.pdf`);
    const outputFilename = `Rapor_${student.nama_lengkap.replace(/\s+/g, '_')}.pdf`;

    // 4. Generate PDF
    await generateRaporPDF(student, gradesRows, outputPathFinal);

    // 5. Send file for download and cleanup
    res.download(outputPathFinal, outputFilename, (err) => {
      if (err) {
        console.error('Error sending PDF to client:', err);
      }
      // Cleanup the temporary file
      fs.unlink(outputPathFinal, (unlinkErr) => {
        if (unlinkErr) {
          console.error('Error deleting temporary PDF file:', unlinkErr);
        }
      });
    });

  } catch (error) {
    console.error('Error in downloadRaporPDF:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

module.exports = {
  getDashboard,
  getGradesDetail,
  getRapor,
  getAcademicInfo,
  getPortofolio,
  getDownloadRaporPage,
  downloadRaporPDF
};
