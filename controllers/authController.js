const pool = require('../config/database');
const { hashPassword, comparePassword, validateEmail, sanitizeInput } = require('../utils/auth-utils');

// Get login page
async function getLogin(req, res) {
  res.render('auth/login', { title: 'Login' });
}

// Handle login
async function handleLogin(req, res) {
  try {
    const { username, password, role } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Username dan password harus diisi'
      });
    }

    // Find user in 'pengguna' table
    const [users] = await pool.query(
      'SELECT * FROM pengguna WHERE username = ?',
      [sanitizeInput(username)]
    );

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false,
        error: 'Username atau Password salah'
      });
    }

    const user = users[0];

    // --- Role Validation ---
    // Check if the role selected on login page matches the user's actual role
    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        error: `Akun Anda terdaftar sebagai ${user.role}, bukan ${role}.`
      });
    }

    // --- Smart Password Validation ---
    let passwordValid = false;
    const storedPassword = user.password || '';

    // Check if the stored password looks like a bcrypt hash
    if (storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$') || storedPassword.startsWith('$2y$')) {
        // It's a hash, use bcrypt to compare
        passwordValid = await comparePassword(password, storedPassword);
    } else {
        // It's not a hash, assume plaintext password for development
        passwordValid = (password === storedPassword);
    }

    if (!passwordValid) {
      return res.status(401).json({ 
        success: false,
        error: 'Username atau Password salah'
      });
    }

    // --- End Smart Password Validation ---

    // Set session based on role
    if (user.role === 'siswa') {
      const [siswaData] = await pool.query('SELECT * FROM siswa WHERE id_pengguna = ?', [user.id_pengguna]);
      if (siswaData.length === 0) {
        return res.status(500).json({ success: false, error: 'Data siswa tidak ditemukan untuk pengguna ini.' });
      }
      const siswa = siswaData[0];
      req.session.user = {
        id_pengguna: user.id_pengguna,
        siswa_id: siswa.id_siswa,
        nama_siswa: siswa.nama_lengkap,
        role: 'siswa'
      };
      return res.json({ success: true, redirect: '/student/dashboard' });

    } else if (user.role === 'guru') {
      const [guruData] = await pool.query('SELECT * FROM guru WHERE id_pengguna = ?', [user.id_pengguna]);
      if (guruData.length === 0) {
        return res.status(500).json({ success: false, error: 'Data guru tidak ditemukan untuk pengguna ini.' });
      }
      const guru = guruData[0];
      req.session.user = {
        id_pengguna: user.id_pengguna,
        guru_id: guru.id_guru,
        nama_siswa: guru.nama_guru, 
        role: 'guru'
      };
      return res.json({ success: true, redirect: '/teacher/dashboard' });
    } else if (user.role === 'admin') {
      req.session.user = {
        id_pengguna: user.id_pengguna,
        nama_siswa: user.username,
        role: 'admin'
      };
      return res.json({ success: true, redirect: '/admin/dashboard' });
    } else {
        return res.status(403).json({ 
            success: false,
            error: 'Role Anda tidak memiliki akses.'
        });
    }

  } catch (error) {
    console.error('Error in handleLogin:', error);
    res.status(500).json({ 
      success: false,
      error: 'Terjadi kesalahan pada server, coba lagi.'
    });
  }
}

// Get register page
async function getRegister(req, res) {
  res.render('auth/register', { title: 'Daftar' });
}

// Handle register (for students only)
async function handleRegister(req, res) {
  try {
    const { nisn, nama_siswa, email, password, confirm_password, kelas } = req.body;

    // Validate input
    if (!nisn || !nama_siswa || !email || !password || !confirm_password || !kelas) {
      return res.status(400).render('auth/register', { 
        title: 'Daftar',
        error: 'Semua field harus diisi'
      });
    }

    if (password !== confirm_password) {
      return res.status(400).render('auth/register', { 
        title: 'Daftar',
        error: 'Password tidak cocok'
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).render('auth/register', { 
        title: 'Daftar',
        error: 'Email tidak valid'
      });
    }

    // Check if NISN already exists
    const [existingNISN] = await pool.query(
      'SELECT siswa_id FROM siswa WHERE nisn = ?',
      [sanitizeInput(nisn)]
    );

    if (existingNISN.length > 0) {
      return res.status(400).render('auth/register', { 
        title: 'Daftar',
        error: 'NISN sudah terdaftar'
      });
    }

    // Check if email already exists
    const [existingEmail] = await pool.query(
      'SELECT siswa_id FROM siswa WHERE email = ?',
      [sanitizeInput(email)]
    );

    if (existingEmail.length > 0) {
      return res.status(400).render('auth/register', { 
        title: 'Daftar',
        error: 'Email sudah terdaftar'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Insert new student
    await pool.query(
      'INSERT INTO siswa (nisn, nama_siswa, email, password_hash, kelas) VALUES (?, ?, ?, ?, ?)',
      [
        sanitizeInput(nisn),
        sanitizeInput(nama_siswa),
        sanitizeInput(email),
        hashedPassword,
        sanitizeInput(kelas)
      ]
    );

    // Redirect to login with success message
    res.render('auth/login', { 
      title: 'Login',
      success: 'Pendaftaran berhasil! Silakan login dengan akun Anda'
    });
  } catch (error) {
    console.error('Error in handleRegister:', error);
    res.status(500).render('auth/register', { 
      title: 'Daftar',
      error: 'Terjadi kesalahan, coba lagi'
    });
  }
}

// Handle logout
function handleLogout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/');
  });
}

module.exports = {
  getLogin,
  handleLogin,
  getRegister,
  handleRegister,
  handleLogout
};
