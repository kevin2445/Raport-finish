const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/auth/login');
  }
  next();
};

const requireStudent = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/auth/login');
  }
  if (req.session.user.role !== 'siswa') {
    return res.status(403).render('403', { title: 'Akses Ditolak' });
  }
  next();
};

const requireTeacher = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/auth/login');
  }
  if (req.session.user.role !== 'guru') {
    return res.status(403).render('403', { title: 'Akses Ditolak' });
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/auth/login');
  }
  if (req.session.user.role !== 'admin') {
    return res.status(403).render('403', { title: 'Akses Ditolak' });
  }
  next();
};

module.exports = {
  requireAuth,
  requireStudent,
  requireTeacher,
  requireAdmin
};
