const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS semesters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    number INTEGER NOT NULL UNIQUE,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    reg TEXT NOT NULL UNIQUE,
    dept TEXT NOT NULL,
    year INTEGER NOT NULL DEFAULT 1,
    password_hash TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    semester_id INTEGER NOT NULL,
    max INTEGER NOT NULL DEFAULT 100,
    pass INTEGER NOT NULL DEFAULT 50,
    FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS grading_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    grade TEXT NOT NULL UNIQUE,
    min REAL NOT NULL,
    max REAL NOT NULL,
    desc TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS marks (
    student_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    score REAL NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id, subject_id),
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
  );
`);

function ensureColumn(tableName, columnName, columnDef) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (!columns.some((c) => c.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`);
  }
}

ensureColumn('students', 'password_hash', 'TEXT');
ensureColumn('teachers', 'password_hash', 'TEXT');

function seedIfEmpty() {
  const { count: semesterCount } = db
    .prepare('SELECT COUNT(*) AS count FROM semesters')
    .get();

  if (semesterCount === 0) {
    const seedTx = db.transaction(() => {
      const insertSemester = db.prepare(
        'INSERT INTO semesters (id, name, number, active) VALUES (?, ?, ?, ?)'
      );
      insertSemester.run(1, 'Semester 1', 1, 1);
      insertSemester.run(2, 'Semester 2', 2, 1);

      const insertStudent = db.prepare(
        'INSERT INTO students (id, name, email, reg, dept, year, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      insertStudent.run(
        1,
        'Arjun Kumar',
        'arjun@gmail.com',
        'REG2026001',
        'Computer Science',
        1,
        hashPassword('student123')
      );
      insertStudent.run(
        2,
        'Priya Sharma',
        'priya@gmail.com',
        'REG2026002',
        'Computer Science',
        1,
        hashPassword('student123')
      );

      const insertTeacher = db.prepare(
        'INSERT INTO teachers (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
      );
      insertTeacher.run(
        1,
        'Prof. Sarah Jenkins',
        'teacher@school.edu',
        hashPassword('teacher123')
      );

      const insertSubject = db.prepare(
        'INSERT INTO subjects (id, code, name, semester_id, max, pass) VALUES (?, ?, ?, ?, ?, ?)'
      );
      insertSubject.run(1, 'CS101', 'Mathematics I', 1, 100, 50);
      insertSubject.run(2, 'CS102', 'Programming in C', 1, 100, 50);
      insertSubject.run(3, 'CS103', 'Digital Logic', 1, 100, 50);
      insertSubject.run(4, 'CS201', 'Data Structures', 2, 100, 50);
      insertSubject.run(5, 'CS202', 'Database Systems', 2, 100, 50);
      insertSubject.run(6, 'CS203', 'Web Technologies', 2, 100, 50);

      const insertRule = db.prepare(
        'INSERT INTO grading_rules (id, grade, min, max, desc) VALUES (?, ?, ?, ?, ?)'
      );
      insertRule.run(1, 'A+', 90, 100, 'Outstanding');
      insertRule.run(2, 'A', 80, 89.99, 'Excellent');
      insertRule.run(3, 'B', 70, 79.99, 'Very Good');
      insertRule.run(4, 'C', 60, 69.99, 'Good');
      insertRule.run(5, 'D', 50, 59.99, 'Pass');
      insertRule.run(6, 'F', 0, 49.99, 'Reappear');

      const insertMark = db.prepare(
        'INSERT INTO marks (student_id, subject_id, score) VALUES (?, ?, ?)'
      );
      insertMark.run(1, 1, 88);
      insertMark.run(1, 2, 92);
      insertMark.run(1, 3, 79);
      insertMark.run(1, 4, 85);
      insertMark.run(1, 5, 90);
      insertMark.run(1, 6, 81);

      insertMark.run(2, 1, 91);
      insertMark.run(2, 2, 84);
      insertMark.run(2, 3, 42);
    });

    seedTx();
  }

  // Backfill password hashes on existing rows if upgrading from an unauthenticated DB
  const studentsWithoutPass = db
    .prepare('SELECT id FROM students WHERE password_hash IS NULL')
    .all();
  if (studentsWithoutPass.length > 0) {
    const updateStudentPass = db.prepare(
      'UPDATE students SET password_hash = ? WHERE id = ?'
    );
    for (const s of studentsWithoutPass) {
      updateStudentPass.run(hashPassword('student123'), s.id);
    }
  }

  const teachersWithoutPass = db
    .prepare('SELECT id FROM teachers WHERE password_hash IS NULL')
    .all();
  if (teachersWithoutPass.length > 0) {
    const updateTeacherPass = db.prepare(
      'UPDATE teachers SET password_hash = ? WHERE id = ?'
    );
    for (const t of teachersWithoutPass) {
      updateTeacherPass.run(hashPassword('teacher123'), t.id);
    }
  }

  const { count: adminCount } = db
    .prepare('SELECT COUNT(*) AS count FROM admins')
    .get();
  if (adminCount === 0) {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@school.edu').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    db.prepare('INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)').run(
      'System Administrator',
      adminEmail,
      hashPassword(adminPassword)
    );
  }
}

seedIfEmpty();

module.exports = { db, hashPassword, verifyPassword };
