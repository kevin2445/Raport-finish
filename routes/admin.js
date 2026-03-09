const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');

// Apply auth middleware
router.use(requireAdmin);

// Dashboard View
router.get('/dashboard', adminController.getDashboard);

// API Unified Endpoints
router.get('/api/all', adminController.getAllData);
router.post('/api/save', adminController.saveData);
router.delete('/api/:type/:id', adminController.deleteResource);

module.exports = router;
