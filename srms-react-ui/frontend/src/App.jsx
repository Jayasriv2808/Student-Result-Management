import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import LoginScreen from './components/LoginScreen';
import AdminPortal from './components/AdminPortal';
import TeacherPortal from './components/TeacherPortal';
import StudentPortal from './components/StudentPortal';
import {
  clearToken,
  createStudent,
  createTeacher,
  deleteStudent,
  deleteTeacher,
  fetchBootstrap,
  fetchMe,
  getToken,
  login,
  updateMark,
} from './api/client';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeStudentIndex, setActiveStudentIndex] = useState(0);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [gradingRules, setGradingRules] = useState([]);
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPortalData = useCallback(async () => {
    const data = await fetchBootstrap();
    setStudents(data.students);
    setTeachers(data.teachers);
    setSemesters(data.semesters);
    setSubjects(data.subjects);
    setGradingRules(data.gradingRules);
    setMarks(data.marks);
    setActiveStudentIndex(0);
  }, []);

  const restoreSession = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { user: currentUser } = await fetchMe();
      await loadPortalData();
      setUser(currentUser);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [loadPortalData]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  async function handleLogin({ role, email, password }) {
    const authenticatedUser = await login(role, email, password);
    await loadPortalData();
    setUser(authenticatedUser);
    setError('');
  }

  function handleLogout() {
    clearToken();
    setUser(null);
    setStudents([]);
    setTeachers([]);
    setSemesters([]);
    setSubjects([]);
    setGradingRules([]);
    setMarks({});
    setActiveStudentIndex(0);
    setError('');
  }

  async function handleAddStudent(student) {
    const created = await createStudent(student);
    setStudents((prev) => [...prev, created]);
    return created;
  }

  async function handleDeleteStudent(id) {
    await deleteStudent(id);
    setStudents((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeStudentIndex >= next.length) {
        setActiveStudentIndex(Math.max(0, next.length - 1));
      }
      return next;
    });
    setMarks((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  async function handleAddTeacher(teacher) {
    const created = await createTeacher(teacher);
    setTeachers((prev) => [...prev, created]);
    return created;
  }

  async function handleDeleteTeacher(id) {
    await deleteTeacher(id);
    setTeachers((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleUpdateMark(studentId, subject, rawValue) {
    const nextValue =
      rawValue === '' ? '' : Math.min(subject.max, Math.max(0, Number(rawValue)));

    setMarks((prev) => {
      const nextStudentMarks = { ...(prev[studentId] || {}) };
      if (nextValue === '') {
        delete nextStudentMarks[subject.id];
      } else {
        nextStudentMarks[subject.id] = nextValue;
      }
      return {
        ...prev,
        [studentId]: nextStudentMarks,
      };
    });

    try {
      await updateMark(studentId, subject.id, nextValue);
    } catch (err) {
      setError(err.message || 'Failed to save mark');
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <Header user={user} onLogout={handleLogout} />

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)] text-xs font-medium">
            <span>{error}</span>
            <button
              type="button"
              onClick={restoreSession}
              className="px-3 py-1 rounded-lg bg-[var(--danger)] text-white font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">
            Loading SRMS...
          </div>
        ) : !user ? (
          <LoginScreen onLogin={handleLogin} />
        ) : (
          <>
            {user.role === 'admin' && (
              <AdminPortal
                students={students}
                teachers={teachers}
                semesters={semesters}
                subjects={subjects}
                gradingRules={gradingRules}
                marks={marks}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
                onAddTeacher={handleAddTeacher}
                onDeleteTeacher={handleDeleteTeacher}
              />
            )}

            {user.role === 'teacher' && (
              <TeacherPortal
                students={students}
                semesters={semesters}
                subjects={subjects}
                gradingRules={gradingRules}
                marks={marks}
                onUpdateMark={handleUpdateMark}
              />
            )}

            {user.role === 'student' && (
              <StudentPortal
                students={students}
                activeStudentIndex={activeStudentIndex}
                onChangeStudentIndex={setActiveStudentIndex}
                semesters={semesters}
                subjects={subjects}
                marks={marks}
                gradingRules={gradingRules}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
