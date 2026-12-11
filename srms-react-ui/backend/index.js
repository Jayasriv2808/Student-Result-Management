const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { db, hashPassword, verifyPassword } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const AUTH_SECRET = process.env.AUTH_SECRET || 'srms-local-dev-secret-change-in-prod';
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

app.use(cors());
app.use(express.json());

function signToken(payload) {
  const body = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.user = payload;
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

function getStudents() {
  return db
    .prepare('SELECT id, name, email, reg, dept, year FROM students ORDER BY id ASC')
    .all();
}

function getStudentById(id) {
  return db
    .prepare('SELECT id, name, email, reg, dept, year FROM students WHERE id = ?')
    .get(id);
}

function getTeachers() {
  return db
    .prepare('SELECT id, name, email FROM teachers ORDER BY id ASC')
    .all();
}

function getSemesters() {
  return db
    .prepare('SELECT id, name, number, active FROM semesters ORDER BY number ASC')
    .all()
    .map((row) => ({ ...row, active: Boolean(row.active) }));
}

function getSubjects() {
  return db
    .prepare(
      'SELECT id, code, name, semester_id AS semesterId, max, pass FROM subjects ORDER BY semester_id ASC, id ASC'
    )
    .all();
}

function getGradingRules() {
  return db
    .prepare('SELECT id, grade, min, max, desc FROM grading_rules ORDER BY min DESC')
    .all();
}

function getMarksMap(studentId = null) {
  const rows = studentId
    ? db
        .prepare('SELECT student_id, subject_id, score FROM marks WHERE student_id = ?')
        .all(studentId)
    : db.prepare('SELECT student_id, subject_id, score FROM marks').all();

  const marks = {};
  for (const row of rows) {
    if (!marks[row.student_id]) {
      marks[row.student_id] = {};
    }
    marks[row.student_id][row.subject_id] = row.score;
  }
  return marks;
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/auth/login', (req, res) => {
  const role = typeof req.body?.role === 'string' ? req.body.role.trim().toLowerCase() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!['student', 'teacher', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Invalid login role.' });
  }
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    let account = null;
    if (role === 'student') {
      account = db
        .prepare('SELECT id, name, email, reg, dept, year, password_hash FROM students WHERE LOWER(email) = ?')
        .get(email);
    } else if (role === 'teacher') {
      account = db
        .prepare('SELECT id, name, email, password_hash FROM teachers WHERE LOWER(email) = ?')
        .get(email);
    } else {
      account = db
        .prepare('SELECT id, name, email, password_hash FROM admins WHERE LOWER(email) = ?')
        .get(email);
    }

    if (!account || !verifyPassword(password, account.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: account.id,
      role,
      name: account.name,
      email: account.email,
      ...(role === 'student'
        ? { reg: account.reg, dept: account.dept, year: account.year }
        : {}),
    };

    const token = signToken(user);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Authentication failed.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const { exp, ...user } = req.user;
  res.json({ user });
});

app.get('/api/bootstrap', requireAuth, (req, res) => {
  try {
    if (req.user.role === 'student') {
      const ownStudent = getStudentById(req.user.id);
      return res.json({
        students: ownStudent ? [ownStudent] : [],
        teachers: [],
        semesters: getSemesters(),
        subjects: getSubjects(),
        gradingRules: getGradingRules(),
        marks: getMarksMap(req.user.id),
      });
    }

    if (req.user.role === 'teacher') {
      return res.json({
        students: getStudents(),
        teachers: [],
        semesters: getSemesters(),
        subjects: getSubjects(),
        gradingRules: getGradingRules(),
        marks: getMarksMap(),
      });
    }

    res.json({
      students: getStudents(),
      teachers: getTeachers(),
      semesters: getSemesters(),
      subjects: getSubjects(),
      gradingRules: getGradingRules(),
      marks: getMarksMap(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load application data' });
  }
});

app.get('/api/students', requireAuth, (req, res) => {
  try {
    if (req.user.role === 'student') {
      const own = getStudentById(req.user.id);
      return res.json(own ? [own] : []);
    }
    res.json(getStudents());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

app.post('/api/students', requireAuth, requireRole('admin'), (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const reg = typeof req.body?.reg === 'string' ? req.body.reg.trim() : '';
  const dept = typeof req.body?.dept === 'string' ? req.body.dept.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const year = Number.isInteger(req.body?.year) && req.body.year > 0 ? req.body.year : 1;

  if (!name || !email || !reg || !dept || !password) {
    return res
      .status(400)
      .json({ error: 'name, email, reg, dept, and password are required' });
  }
  if (password.length < 6) {
    return res
      .status(400)
      .json({ error: 'Password must be at least 6 characters long' });
  }

  try {
    const info = db
      .prepare(
        'INSERT INTO students (name, email, reg, dept, year, password_hash) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(name, email, reg, dept, year, hashPassword(password));

    const created = getStudentById(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'A student with that email or registration number already exists',
      });
    }
    res.status(500).json({ error: 'Failed to create student' });
  }
});

app.delete('/api/students/:id', requireAuth, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid student id' });
  }

  try {
    const info = db.prepare('DELETE FROM students WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete student' });
  }
});

app.get('/api/teachers', requireAuth, requireRole('admin'), (req, res) => {
  try {
    res.json(getTeachers());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teachers' });
  }
});

app.post('/api/teachers', requireAuth, requireRole('admin'), (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  try {
    const info = db
      .prepare('INSERT INTO teachers (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, hashPassword(password));

    const created = db
      .prepare('SELECT id, name, email FROM teachers WHERE id = ?')
      .get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'A teacher with that email already exists' });
    }
    res.status(500).json({ error: 'Failed to create teacher' });
  }
});

app.delete('/api/teachers/:id', requireAuth, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid teacher id' });
  }

  try {
    const info = db.prepare('DELETE FROM teachers WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Teacher not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete teacher' });
  }
});

app.get('/api/semesters', requireAuth, (req, res) => {
  try {
    res.json(getSemesters());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch semesters' });
  }
});

app.get('/api/subjects', requireAuth, (req, res) => {
  try {
    res.json(getSubjects());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch subjects' });
  }
});

app.get('/api/grading-rules', requireAuth, (req, res) => {
  try {
    res.json(getGradingRules());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch grading rules' });
  }
});

app.get('/api/marks', requireAuth, (req, res) => {
  try {
    if (req.user.role === 'student') {
      return res.json(getMarksMap(req.user.id));
    }
    res.json(getMarksMap());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch marks' });
  }
});

app.put('/api/marks', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
  const studentId = Number(req.body?.studentId);
  const subjectId = Number(req.body?.subjectId);
  const rawScore = req.body?.score;

  if (
    !Number.isInteger(studentId) ||
    studentId <= 0 ||
    !Number.isInteger(subjectId) ||
    subjectId <= 0
  ) {
    return res.status(400).json({ error: 'Valid studentId and subjectId are required' });
  }

  try {
    const student = db.prepare('SELECT id FROM students WHERE id = ?').get(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const subject = db.prepare('SELECT id, max FROM subjects WHERE id = ?').get(subjectId);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    if (rawScore === '' || rawScore === null || rawScore === undefined) {
      db.prepare('DELETE FROM marks WHERE student_id = ? AND subject_id = ?').run(
        studentId,
        subjectId
      );
      return res.json({ studentId, subjectId, deleted: true });
    }

    const numericScore = Number(rawScore);
    if (!Number.isFinite(numericScore)) {
      return res.status(400).json({ error: 'score must be a valid number' });
    }

    const clampedScore = Math.min(subject.max, Math.max(0, numericScore));

    db.prepare(
      `INSERT INTO marks (student_id, subject_id, score, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(student_id, subject_id)
       DO UPDATE SET score = excluded.score, updated_at = CURRENT_TIMESTAMP`
    ).run(studentId, subjectId, clampedScore);

    res.json({ studentId, subjectId, score: clampedScore });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update mark' });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
