// Calculate grade predicate (A/B/C/D)
function calculatePredikat(score, kkm = 75) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= kkm) return 'D';
  return 'E'; // Below KKM
}

// Calculate IPK (Grade Point Average) for SMK
function calculateIPK(grades) {
  if (!grades || grades.length === 0) return 0;
  
  const totalScore = grades.reduce((sum, g) => sum + (g.nilai_akhir || 0), 0);
  return (totalScore / grades.length).toFixed(2);
}

// Calculate class ranking
function calculateClassRanking(studentId, allStudents) {
  if (!allStudents || allStudents.length === 0) return 1;
  
  // Sort by IPK descending
  const sorted = allStudents.sort((a, b) => b.ipk - a.ipk);
  const rank = sorted.findIndex(s => s.siswa_id === studentId) + 1;
  return rank > 0 ? rank : allStudents.length;
}

// Extract skills from academic grades for CV building
function extractSkillsFromGrades(grades) {
  const skillMapping = {
    'Matematika': ['Problem Solving', 'Analytical Thinking', 'Numeracy'],
    'Bahasa Indonesia': ['Communication', 'Writing', 'Critical Thinking'],
    'Bahasa Inggris': ['Communication', 'Language Proficiency', 'Presentation'],
    'Fisika': ['Problem Solving', 'Analytical Thinking', 'Scientific Method'],
    'Kimia': ['Analytical Thinking', 'Laboratory Skills', 'Scientific Method'],
    'Biologi': ['Research', 'Critical Thinking', 'Scientific Method'],
    'Sejarah Indonesia': ['Critical Thinking', 'Research', 'Communication'],
    'Pendidikan Agama': ['Leadership', 'Communication', 'Ethical Values'],
    'PJOK': ['Teamwork', 'Leadership', 'Physical Fitness'],
    'Seni Budaya': ['Creativity', 'Communication', 'Cultural Awareness']
  };

  const skills = new Set();
  
  grades.forEach(grade => {
    if (grade.nilai_akhir >= 85) {
      const subjectSkills = skillMapping[grade.mata_pelajaran] || ['Academic Excellence'];
      subjectSkills.forEach(skill => skills.add(skill));
    }
  });

  return Array.from(skills);
}

// Calculate attendance percentage
function calculateAttendancePercentage(totalDays, absenceDays) {
  if (totalDays === 0) return 0;
  const attendance = ((totalDays - absenceDays) / totalDays) * 100;
  return Math.round(attendance);
}

// Format date to Indonesian locale
function formatDateIndonesian(date) {
  const options = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    timeZone: 'Asia/Jakarta'
  };
  return new Date(date).toLocaleDateString('id-ID', options);
}

// Get semester info
function getSemesterInfo(semesterNumber = 1) {
  const academicYear = new Date().getFullYear();
  if (semesterNumber === 1) {
    return `Semester 1 Tahun Pelajaran ${academicYear}/${academicYear + 1}`;
  }
  return `Semester 2 Tahun Pelajaran ${academicYear}/${academicYear + 1}`;
}

module.exports = {
  calculatePredikat,
  calculateIPK,
  calculateClassRanking,
  extractSkillsFromGrades,
  calculateAttendancePercentage,
  formatDateIndonesian,
  getSemesterInfo
};
