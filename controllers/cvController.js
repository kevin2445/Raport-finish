const pool = require('../config/database');
const PDFDocument = require('pdfkit');
const { formatDateIndonesian } = require('../utils/data-utils'); // Removed unused utils

// Get CV builder page
async function getCVBuilder(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // Get student info (Corrected)
    const [studentData] = await pool.query(
      'SELECT s.*, j.nama_jurusan FROM siswa s LEFT JOIN jurusan j ON s.id_jurusan = j.id_jurusan WHERE s.id_siswa = ?',
      [siswaId]
    );

    if (studentData.length === 0) {
      return res.status(404).render('404', { title: 'Siswa tidak ditemukan' });
    }
    const student = studentData[0];

    // Get skills, experiences, etc. from new CV tables
    const [skillsData] = await pool.query('SELECT * FROM cv_keahlian WHERE id_siswa = ?', [siswaId]);
    const [prestasiData] = await pool.query('SELECT * FROM prestasi WHERE id_siswa = ?', [siswaId]);
    const [pklData] = await pool.query('SELECT * FROM pkl_magang WHERE id_siswa = ?', [siswaId]);

    // Corrected Render Path
    res.render('cv/builder', {
      title: 'Career Builder - CV',
      student,
      skills: skillsData,
      achievements: prestasiData,
      internships: pklData,
      formatDate: formatDateIndonesian
    });
  } catch (error) {
    console.error('Error in getCVBuilder:', error);
    res.status(500).render('500', { 
      title: 'Error', 
      error: error.message 
    });
  }
}

// Get CV preview
async function getCVPreview(req, res) {
    // This function might need a different view or can be merged with the builder
    // For now, redirecting to the builder
    res.redirect('/cv/builder');
}

// Save CV data
async function saveCV(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;
    const { skills, achievements, internships } = req.body;

    // NOTE: This requires a more complex transaction logic to update multiple tables (cv_keahlian, prestasi, pkl_magang)
    // For now, returning a success message as a placeholder for the complex logic.
    
    console.log('Received CV data for student:', siswaId, { skills, achievements, internships });

    res.json({ success: true, message: 'CV berhasil disimpan (Logic Placeholder)' });
  } catch (error) {
    console.error('Error in saveCV:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// Generate CV PDF
async function generateCVPDF(req, res) {
  try {
    const siswaId = req.session.user.siswa_id;

    // Get all necessary data
    const [studentData] = await pool.query('SELECT s.*, j.nama_jurusan, p.email FROM siswa s LEFT JOIN jurusan j ON s.id_jurusan = j.id_jurusan LEFT JOIN pengguna p ON s.id_pengguna = p.id_pengguna WHERE s.id_siswa = ?', [siswaId]);
    const [skillsData] = await pool.query('SELECT * FROM cv_keahlian WHERE id_siswa = ?', [siswaId]);
    const [prestasiData] = await pool.query('SELECT * FROM prestasi WHERE id_siswa = ?', [siswaId]);
    const [pklData] = await pool.query('SELECT * FROM pkl_magang WHERE id_siswa = ?', [siswaId]);

    if (studentData.length === 0) {
      return res.status(404).send('Siswa tidak ditemukan');
    }
    const student = studentData[0];

    // Create PDF
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="CV_${student.nama_lengkap}.pdf"`);
    doc.pipe(res);

    // --- PDF Content ---
    doc.fontSize(24).font('Helvetica-Bold').text(student.nama_lengkap, { align: 'center' });
    doc.fontSize(12).font('Helvetica').text(student.nama_jurusan, { align: 'center' });
    doc.fontSize(10).text(student.email || 'No Email', { align: 'center' });
    doc.moveDown(2);

    // Pengalaman PKL/Magang
    if (pklData.length > 0) {
      doc.fontSize(16).font('Helvetica-Bold').text('Pengalaman Magang');
      doc.lineCap('round').moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);
      pklData.forEach(pkl => {
        doc.fontSize(12).font('Helvetica-Bold').text(`${pkl.divisi} di ${pkl.nama_perusahaan}`);
        doc.fontSize(10).font('Helvetica-Oblique').text(`Durasi: ${pkl.durasi_bulan} bulan`);
        doc.fontSize(10).font('Helvetica').text(pkl.deskripsi_pekerjaan || '');
        doc.moveDown();
      });
    }
    
    // Keahlian
    if (skillsData.length > 0) {
      doc.fontSize(16).font('Helvetica-Bold').text('Keahlian');
      doc.lineCap('round').moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      const skillColumns = {
          column1: [],
          column2: []
      };
      skillsData.forEach((skill, i) => {
          if (i % 2 === 0) skillColumns.column1.push(skill.nama_skill);
          else skillColumns.column2.push(skill.nama_skill);
      });
      doc.list(skillColumns.column1, { columns: 2, columnGap: 15, height: 100 });
      doc.moveDown();
    }

    // Prestasi
    if (prestasiData.length > 0) {
        doc.fontSize(16).font('Helvetica-Bold').text('Prestasi');
        doc.lineCap('round').moveTo(50, doc.y).lineTo(550, doc.y).stroke();
        doc.moveDown(0.5);
        prestasiData.forEach(p => {
            doc.fontSize(10).font('Helvetica').text(`• ${p.nama_prestasi} (${p.tingkat} - ${p.tahun})`);
        });
    }

    doc.end();

  } catch (error) {
    console.error('Error in generateCVPDF:', error);
    res.status(500).send('Terjadi kesalahan saat membuat PDF.');
  }
}

module.exports = {
  getCVBuilder,
  getCVPreview,
  saveCV,
  generateCVPDF
};
