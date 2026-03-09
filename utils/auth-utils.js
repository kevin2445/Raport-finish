const bcrypt = require('bcryptjs');
const validator = require('validator');

// Hash password
async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
}

// Compare password
async function comparePassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

// Validate email
function validateEmail(email) {
  return validator.isEmail(email);
}

// Validate NISN (Student ID - should be 10 digits)
function validateNISN(nisn) {
  return /^\d{10}$/.test(nisn);
}

// Sanitize input
function sanitizeInput(input) {
  return validator.trim(input);
}

// Escape HTML
function escapeHTML(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Middleware: check if user is authenticated
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  next();
}

// Middleware: check if user is student
function requireStudent(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'siswa') {
    return res.status(403).render('403', { title: 'Akses Ditolak' });
  }
  next();
}

// Middleware: check if user is teacher
function requireTeacher(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'guru') {
    return res.status(403).render('403', { title: 'Akses Ditolak' });
  }
  next();
}

// Middleware: check if user is admin
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).render('403', { title: 'Akses Ditolak' });
  }
  next();
}

module.exports = {
  hashPassword,
  comparePassword,
  validateEmail,
  validateNISN,
  sanitizeInput,
  escapeHTML,
  requireAuth,
  requireStudent,
  requireTeacher,
  requireAdmin
};
