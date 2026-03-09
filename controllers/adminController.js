const pool = require('../config/database');

// --- RENDERING VIEWS ---
async function getDashboard(req, res) {
  try {
    const [students] = await pool.query('SELECT COUNT(*) as total FROM siswa');
    const [teachers] = await pool.query('SELECT COUNT(*) as total FROM guru');
    const [classes] = await pool.query('SELECT COUNT(*) as total FROM kelas');
    const [users] = await pool.query('SELECT role, COUNT(*) as count FROM pengguna GROUP BY role');
    
    res.render('admin/dashboard', {
      title: 'Admin Control Panel',
      stats: {
        students: students[0].total,
        teachers: teachers[0].total,
        classes: classes[0].total,
        users: users
      },
      currentPage: 'dashboard'
    });
  } catch (error) {
    res.status(500).render('500', { error: error.message });
  }
}

// --- MASTER API: FETCH ALL DATA ---
async function getAllData(req, res) {
  try {
    const [students] = await pool.query('SELECT s.id_siswa as id, s.nisn, s.nama_lengkap as nama, k.nama_kelas as kelas, p.username, p.email, p.is_active as status, s.id_kelas, s.id_jurusan FROM siswa s JOIN kelas k ON s.id_kelas = k.id_kelas JOIN pengguna p ON s.id_pengguna = p.id_pengguna');
    const [teachers] = await pool.query('SELECT g.id_guru as id, g.nip, g.nama_guru as nama, k.nama_kelas as wali, p.username, p.is_active as status, g.id_kelas_wali FROM guru g JOIN pengguna p ON g.id_pengguna = p.id_pengguna LEFT JOIN kelas k ON g.id_kelas_wali = k.id_kelas');
    const [classes] = await pool.query('SELECT k.id_kelas as id, k.nama_kelas as nama, k.tingkat, j.nama_jurusan as jurusan, k.id_jurusan FROM kelas k JOIN jurusan j ON k.id_jurusan = j.id_jurusan');
    const [announcements] = await pool.query('SELECT id_pengumuman as id, judul, konten, kategori, target_peran as target, created_at FROM pengumuman ORDER BY created_at DESC');
    const [schedules] = await pool.query('SELECT j.id_jadwal as id, k.nama_kelas, mp.nama_mapel, j.hari, j.jam_mulai, j.jam_selesai FROM jadwal_pelajaran j JOIN kelas k ON j.id_kelas = k.id_kelas JOIN mata_pelajaran mp ON j.id_mapel = mp.id_mapel');
    const [ekskul] = await pool.query('SELECT id_ekskul as id, nama_ekskul as nama, pembina FROM ekstrakurikuler');
    const [tasks] = await pool.query('SELECT id_tugas as id, judul_tugas as judul, status, priority FROM tugas_admin ORDER BY created_at DESC');
    const [school] = await pool.query('SELECT * FROM sekolah LIMIT 1');
    const [majors] = await pool.query('SELECT id_jurusan as id, nama_jurusan as nama FROM jurusan');
    const [mapels] = await pool.query('SELECT id_mapel as id, nama_mapel as nama FROM mata_pelajaran');

    res.json({ success: true, students, teachers, classes, announcements, schedules, ekskul, tasks, school: school[0], majors, mapels });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

// --- SAVE ACTIONS (CREATE / UPDATE) ---
async function saveData(req, res) {
  const { module, data } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (module === 'siswa') {
      if (data.id) {
        const [s] = await conn.query('SELECT id_pengguna FROM siswa WHERE id_siswa = ?', [data.id]);
        await conn.query('UPDATE pengguna SET username=?, email=?, is_active=? WHERE id_pengguna=?', [data.username, data.email, data.status, s[0].id_pengguna]);
        await conn.query('UPDATE siswa SET nisn=?, nama_lengkap=?, id_kelas=?, id_jurusan=? WHERE id_siswa=?', [data.nisn, data.nama, data.id_kelas, data.id_jurusan, data.id]);
      } else {
        const [u] = await conn.query('INSERT INTO pengguna (username, password, role, email, is_active) VALUES (?,?,?,?,?)', [data.username, data.password, 'siswa', data.email, 1]);
        await conn.query('INSERT INTO siswa (id_pengguna, nisn, nama_lengkap, id_kelas, id_jurusan) VALUES (?,?,?,?,?)', [u.insertId, data.nisn, data.nama, data.id_kelas, data.id_jurusan]);
      }
    } else if (module === 'guru') {
      if (data.id) {
        const [g] = await conn.query('SELECT id_pengguna FROM guru WHERE id_guru = ?', [data.id]);
        await conn.query('UPDATE pengguna SET username=?, email=?, is_active=? WHERE id_pengguna=?', [data.username, data.email, data.status, g[0].id_pengguna]);
        await conn.query('UPDATE guru SET nip=?, nama_guru=?, id_kelas_wali=? WHERE id_guru=?', [data.nip, data.nama, data.id_kelas_wali || null, data.id]);
      } else {
        const [u] = await conn.query('INSERT INTO pengguna (username, password, role, email, is_active) VALUES (?,?,?,?,?)', [data.username, data.password, 'guru', data.email, 1]);
        await conn.query('INSERT INTO guru (id_pengguna, nip, nama_guru, id_kelas_wali) VALUES (?,?,?,?)', [u.insertId, data.nip, data.nama, data.id_kelas_wali || null]);
      }
    } else if (module === 'pengumuman') {
      if (data.id) await conn.query('UPDATE pengumuman SET judul=?, konten=?, kategori=?, target_peran=? WHERE id_pengumuman=?', [data.judul, data.konten, data.kategori, data.target, data.id]);
      else await conn.query('INSERT INTO pengumuman (judul, konten, kategori, target_peran) VALUES (?,?,?,?)', [data.judul, data.konten, data.kategori, data.target]);
    } else if (module === 'jadwal') {
      if (data.id) await conn.query('UPDATE jadwal_pelajaran SET id_kelas=?, id_mapel=?, hari=?, jam_mulai=?, jam_selesai=? WHERE id_jadwal=?', [data.id_kelas, data.id_mapel, data.hari, data.jam_mulai, data.jam_selesai, data.id]);
      else await conn.query('INSERT INTO jadwal_pelajaran (id_kelas, id_mapel, hari, jam_mulai, jam_selesai) VALUES (?,?,?,?,?)', [data.id_kelas, data.id_mapel, data.hari, data.jam_mulai, data.jam_selesai]);
    } else if (module === 'tugas') {
      if (data.id) await conn.query('UPDATE tugas_admin SET judul_tugas=?, status=?, priority=? WHERE id_tugas=?', [data.judul, data.status, data.priority, data.id]);
      else await conn.query('INSERT INTO tugas_admin (judul_tugas, status, priority) VALUES (?,?,?)', [data.judul, data.status, data.priority]);
    }

    await conn.commit();
    res.json({ success: true, message: 'Operasi Berhasil!' });
  } catch (e) { await conn.rollback(); res.status(500).json({ success: false, message: e.message }); }
  finally { conn.release(); }
}

// --- DELETE ACTIONS ---
async function deleteResource(req, res) {
  const { type, id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (type === 'siswa') {
      const [s] = await conn.query('SELECT id_pengguna FROM siswa WHERE id_siswa = ?', [id]);
      await conn.query('DELETE FROM siswa WHERE id_siswa = ?', [id]);
      await conn.query('DELETE FROM pengguna WHERE id_pengguna = ?', [s[0].id_pengguna]);
    } else if (type === 'guru') {
      const [g] = await conn.query('SELECT id_pengguna FROM guru WHERE id_guru = ?', [id]);
      await conn.query('DELETE FROM guru WHERE id_guru = ?', [id]);
      await conn.query('DELETE FROM pengguna WHERE id_pengguna = ?', [g[0].id_pengguna]);
    } else if (type === 'pengumuman') {
      await conn.query('DELETE FROM pengumuman WHERE id_pengumuman = ?', [id]);
    } else if (type === 'jadwal') {
      await conn.query('DELETE FROM jadwal_pelajaran WHERE id_jadwal = ?', [id]);
    } else if (type === 'tugas') {
      await conn.query('DELETE FROM tugas_admin WHERE id_tugas = ?', [id]);
    }
    await conn.commit();
    res.json({ success: true, message: 'Data dihapus!' });
  } catch (e) { await conn.rollback(); res.status(500).json({ success: false, message: e.message }); }
  finally { conn.release(); }
}

module.exports = {
  getDashboard, getAllData, saveData, deleteResource
};
