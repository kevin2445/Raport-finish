const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { requireStudent } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(requireStudent);

// Dashboard
router.get('/dashboard', studentController.getDashboard);

// Grades detail
router.get('/grades', studentController.getGradesDetail);

// Download Rapor PDF (Actual file)
router.get('/download-rapor-pdf', studentController.downloadRaporPDF);

// Download Rapor Page
router.get('/download-rapor', studentController.getDownloadRaporPage);

// Academic Info
router.get('/academic-info', studentController.getAcademicInfo);

// Portofolio
router.get('/portofolio', studentController.getPortofolio);

module.exports = router;
