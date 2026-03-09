const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Login routes
router.get('/login', authController.getLogin);
router.post('/login', authController.handleLogin);

// Register routes
router.get('/register', authController.getRegister);
router.post('/register', authController.handleRegister);

// Logout
router.get('/logout', authController.handleLogout);

module.exports = router;
