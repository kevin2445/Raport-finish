const express = require('express');
const router = express.Router();

// Landing page
router.get('/', (req, res) => {
  res.render('index', { 
    title: 'E-Raport SMK JP 1 - Revolusi Digital Rapor & Karir Siswa',
    isHome: true
  });
});

module.exports = router;
