const pool = require('../config/database');
const XLSX = require('xlsx');
const { formatDateIndonesian } = require('../utils/data-utils');

// Get teacher dashboard
async function getDashboard(req, res) {
  try {
    const guruId = req.session.user.guru_id;

    // Get teacher info
    const [teacherData] = await pool.query(
      'SELECT * FROM guru WHERE id_guru = ?',
      [guruId]
    );

    if (teacherData.length === 0) {
      return res.status(404).render('404', { title: 'Guru tidak ditemukan' });
    }

    const teacher = teacherData[0];

    // Get subjects taught by this teacher
    const [subjectsData] = await pool.query(
      'SELECT DISTINCT mp.* FROM mata_pelajaran mp WHERE mp.id_guru = ?',
      [guruId]
    );

    // Get classes taught
    const [classesData] = await pool.query(
      'SELECT DISTINCT k.nama_kelas FROM kelas k JOIN siswa s ON s.id_kelas = k.id_kelas WHERE EXISTS (SELECT 1 FROM nilai n WHERE n.id_siswa = s.id_siswa AND n.id_guru = ?)',
      [guruId]
    );

    // Get grade input statistics
    const [statsData] = await pool.query(
      `SELECT 
        COUNT(DISTINCT n.id_siswa) as total_students,
        COUNT(n.id_nilai) as total_grades_entered,
        COUNT(CASE WHEN n.nilai_akhir IS NOT NULL THEN 1 END) as completed_grades
       FROM nilai n
       WHERE n.id_guru = ?`,
      [guruId]
    );

    res.render('teacher/dashboard', {
      title: 'Dashboard Guru',
      teacher,
      subjects: subjectsData,
      classes: classesData,
      stats: statsData[0],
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

// Get input grades page
async function getInputGrades(req, res) {
  try {
    const guruId = req.session.user.guru_id;

    // Get teacher info
    const [teacherData] = await pool.query(
      'SELECT * FROM guru WHERE id_guru = ?',
      [guruId]
    );

    // Get subjects taught
    const [subjectsData] = await pool.query(
      'SELECT DISTINCT mp.* FROM mata_pelajaran mp WHERE mp.id_guru = ?',
      [guruId]
    );

    // Get students and their grades
    const [studentsData] = await pool.query(
      `SELECT DISTINCT s.*, n.nilai_pengetahuan, n.nilai_keterampilan, n.nilai_akhir, n.id_mapel as mata_pelajaran_id, n.semester
       FROM siswa s
       LEFT JOIN nilai n ON s.id_siswa = n.id_siswa AND n.id_guru = ?
       ORDER BY s.nama_lengkap`,
      [guruId]
    );

    res.render('teacher/input-nilai', {
      title: 'Input Nilai Siswa',
      teacher: teacherData[0],
      subjects: subjectsData,
      students: studentsData,
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getInputGrades:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// Save grades via form
async function saveGrade(req, res) {
  try {
    const { siswa_id, mata_pelajaran_id, nilai_pengetahuan, nilai_keterampilan, semester } = req.body;
    const guruId = req.session.user.guru_id;

    // Calculate final grade (average of pengetahuan and keterampilan)
    const nilai_akhir = Math.round((parseInt(nilai_pengetahuan) + parseInt(nilai_keterampilan)) / 2);

    // Check if grade exists
    const [existingGrade] = await pool.query(
      'SELECT id_nilai FROM nilai WHERE id_siswa = ? AND id_mapel = ? AND semester = ? AND id_guru = ?',
      [siswa_id, mata_pelajaran_id, semester, guruId]
    );

    if (existingGrade.length > 0) {
      // Update existing grade
      await pool.query(
        'UPDATE nilai SET nilai_pengetahuan = ?, nilai_keterampilan = ?, nilai_akhir = ? WHERE id_nilai = ?',
        [nilai_pengetahuan, nilai_keterampilan, nilai_akhir, existingGrade[0].id_nilai]
      );
    } else {
      // Insert new grade
      await pool.query(
        'INSERT INTO nilai (id_siswa, id_mapel, id_guru, semester, nilai_pengetahuan, nilai_keterampilan, nilai_akhir) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [siswa_id, mata_pelajaran_id, guruId, semester, nilai_pengetahuan, nilai_keterampilan, nilai_akhir]
      );
    }

    res.json({ success: true, message: 'Nilai berhasil disimpan' });
  } catch (error) {
    console.error('Error in saveGrade:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// Download Excel template
async function downloadTemplate(req, res) {
  try {
    const guruId = req.session.user.guru_id;

    // Get students
    const [studentsData] = await pool.query(
      `SELECT DISTINCT s.id_siswa, s.nisn, s.nama_lengkap, k.nama_kelas
       FROM siswa s
       JOIN kelas k ON s.id_kelas = k.id_kelas
       LEFT JOIN nilai n ON s.id_siswa = n.id_siswa AND n.id_guru = ?
       ORDER BY s.nama_lengkap`,
      [guruId]
    );

    // Create workbook
    const ws = XLSX.utils.json_to_sheet(
      studentsData.map(s => ({
        'NISN': s.nisn,
        'Nama Siswa': s.nama_lengkap,
        'Kelas': s.nama_kelas,
        'Nilai Pengetahuan': '',
        'Nilai Keterampilan': '',
        'Catatan': ''
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nilai');

    // Set column widths
    ws['!cols'] = [
      { wch: 12 },
      { wch: 20 },
      { wch: 12 },
      { wch: 18 },
      { wch: 18 },
      { wch: 20 }
    ];

    res.setHeader('Content-Type', 'application/vnd.ms-excel');
    res.setHeader('Content-Disposition', 'attachment; filename="Template_Nilai.xlsx"');
    
    XLSX.write(wb, { bookType: 'xlsx', type: 'stream' });
  } catch (error) {
    console.error('Error in downloadTemplate:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// Upload Excel grades
async function uploadGrades(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File tidak ada' });
    }

    const guruId = req.session.user.guru_id;
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet);

    let successCount = 0;
    let errorCount = 0;

    // Get semester from query
    const semester = req.body.semester || 1;

    for (const row of data) {
      try {
        // Find student by NISN
        const [studentData] = await pool.query(
          'SELECT id_siswa FROM siswa WHERE nisn = ?',
          [row['NISN']]
        );

        if (studentData.length === 0) {
          errorCount++;
          continue;
        }

        const siswa_id = studentData[0].id_siswa;
        const nilai_pengetahuan = parseInt(row['Nilai Pengetahuan']) || 0;
        const nilai_keterampilan = parseInt(row['Nilai Keterampilan']) || 0;
        const nilai_akhir = Math.round((nilai_pengetahuan + nilai_keterampilan) / 2);

        // Get default subject (adjust query based on your needs)
        const [subjectData] = await pool.query(
          'SELECT id_mapel FROM mata_pelajaran WHERE id_guru = ? LIMIT 1',
          [guruId]
        );

        if (subjectData.length === 0) {
          errorCount++;
          continue;
        }

        const mata_pelajaran_id = subjectData[0].id_mapel;

        // Insert or update grade
        const [existingGrade] = await pool.query(
          'SELECT id_nilai FROM nilai WHERE id_siswa = ? AND id_mapel = ? AND semester = ? AND id_guru = ?',
          [siswa_id, mata_pelajaran_id, semester, guruId]
        );

        if (existingGrade.length > 0) {
          await pool.query(
            'UPDATE nilai SET nilai_pengetahuan = ?, nilai_keterampilan = ?, nilai_akhir = ? WHERE id_nilai = ?',
            [nilai_pengetahuan, nilai_keterampilan, nilai_akhir, existingGrade[0].id_nilai]
          );
        } else {
          await pool.query(
            'INSERT INTO nilai (id_siswa, id_mapel, id_guru, semester, nilai_pengetahuan, nilai_keterampilan, nilai_akhir) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [siswa_id, mata_pelajaran_id, guruId, semester, nilai_pengetahuan, nilai_keterampilan, nilai_akhir]
          );
        }

        successCount++;
      } catch (error) {
        console.error('Error processing row:', error);
        errorCount++;
      }
    }

    res.json({ 
      success: true, 
      message: `${successCount} nilai berhasil diinput, ${errorCount} error` 
    });
  } catch (error) {
    console.error('Error in uploadGrades:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// Placeholder for validating grades
async function getValidasiNilai(req, res) {
  try {
    const guruId = req.session.user.guru_id;

    // Get grades entered by this teacher
    const [gradesData] = await pool.query(
      `SELECT n.id_nilai, s.nisn, s.nama_lengkap, k.nama_kelas, mp.nama_mapel, n.nilai_akhir
       FROM nilai n
       JOIN siswa s ON n.id_siswa = s.id_siswa
       JOIN kelas k ON s.id_kelas = k.id_kelas
       JOIN mata_pelajaran mp ON n.id_mapel = mp.id_mapel
       WHERE n.id_guru = ?
       ORDER BY mp.nama_mapel, k.nama_kelas, s.nama_lengkap`,
      [guruId]
    );

    res.render('teacher/validasi-nilai', {
      title: 'Validasi Nilai',
      grades: gradesData,
      currentPage: 'validasi-nilai'
    });
  } catch (error) {
    console.error('Error in getValidasiNilai:', error);
    res.status(500).render('500', { title: 'Error', error: error.message });
  }
}

// Placeholder for getting student data
async function getDataSiswa(req, res) {
  try {
    const guruId = req.session.user.guru_id;

    // Get students taught by this teacher
    const [studentsData] = await pool.query(
      `SELECT DISTINCT s.id_siswa, s.nisn, s.nama_lengkap, k.nama_kelas, p.email, s.status_siswa
       FROM siswa s
       JOIN kelas k ON s.id_kelas = k.id_kelas
       LEFT JOIN pengguna p ON s.id_pengguna = p.id_pengguna
       WHERE EXISTS (SELECT 1 FROM nilai n WHERE n.id_siswa = s.id_siswa AND n.id_guru = ?)
       ORDER BY k.nama_kelas, s.nama_lengkap`,
      [guruId]
    );

    res.render('teacher/data-siswa', {
      title: 'Data Siswa',
      students: studentsData,
      currentPage: 'data-siswa'
    });
  } catch (error) {
    console.error('Error in getDataSiswa:', error);
    res.status(500).render('500', { title: 'Error', error: error.message });
  }
}

module.exports = {
  getDashboard,
  getInputGrades,
  saveGrade,
  downloadTemplate,
  uploadGrades,
  getValidasiNilai,
  getDataSiswa
};
