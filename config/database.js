const mysql = require('mysql2/promise');

// Jika tidak menggunakan file .env, isi langsung nilainya untuk XAMPP
const pool = mysql.createPool({
  host: 'localhost',      // XAMPP default: localhost
  user: 'root',           // XAMPP default: root
  password: 'root',           // XAMPP default: kosong
  database: 'raport_digital', // GANTI dengan nama database yang kamu buat di phpMyAdmin
  port: 3306,             // XAMPP default: 3306
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection dengan async/await yang lebih bersih
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL XAMPP connected successfully');
    connection.release();
  } catch (err) {
    console.error('❌ Database connection error:', err.message);
    console.log('Pastikan MySQL di XAMPP sudah dinyalakan!');
  }
})();

module.exports = pool;