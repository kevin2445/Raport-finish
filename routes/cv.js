const express = require('express');
const router = express.Router();
const cvController = require('../controllers/cvController');
const { requireStudent } = require('../middleware/auth');

// Apply auth middleware
router.use(requireStudent);

// CV Builder
router.get('/builder', cvController.getCVBuilder);

// Save CV
router.post('/save', cvController.saveCV);

// CV Preview
router.get('/preview', cvController.getCVPreview);

// Download CV as PDF
router.get('/download', cvController.generateCVPDF);

module.exports = router;
