const express = require('express');
const router = express.Router();
const multer = require('multer');
const teacherController = require('../controllers/teacherController');
const { requireTeacher } = require('../middleware/auth');

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'));
    }
  }
});

// Apply auth middleware
router.use(requireTeacher);

// Dashboard
router.get('/dashboard', teacherController.getDashboard);

// Dashboard
router.get('/dashboard', teacherController.getDashboard);

// Input grades
router.get('/input-nilai', teacherController.getInputGrades);
router.post('/save-grade', teacherController.saveGrade);

// Download template
router.get('/download-template', teacherController.downloadTemplate);

// Upload grades
router.post('/upload-nilai', upload.single('file'), teacherController.uploadGrades);

// Validasi nilai
router.get('/validasi-nilai', teacherController.getValidasiNilai);

// Data siswa
router.get('/data-siswa', teacherController.getDataSiswa);

module.exports = router;
