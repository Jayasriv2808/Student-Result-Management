import { useMemo, useState } from 'react';
import { computeSemesterResult } from '../utils/results';
import StatusBadge from './StatusBadge';

const ADMIN_TABS = [
  { id: 'students', label: 'Students' },
  { id: 'teachers', label: 'Teachers' },
  { id: 'semesters', label: 'Semesters' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'grading', label: 'Grading Rules' },
  { id: 'results', label: 'Results Overview' },
];

export default function AdminPortal({
  students,
  teachers,
  semesters,
  subjects,
  gradingRules,
  marks,
  onAddStudent,
  onDeleteStudent,
  onAddTeacher,
  onDeleteTeacher,
}) {
  const [activeTab, setActiveTab] = useState('students');
  const [studentSearch, setStudentSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [newStudent, setNewStudent] = useState({
    name: '',
    email: '',
    reg: '',
    dept: 'Computer Science',
    password: '',
  });
  const [teacherSubmitting, setTeacherSubmitting] = useState(false);
  const [teacherError, setTeacherError] = useState('');
  const [newTeacher, setNewTeacher] = useState({
    name: '',
    email: '',
    password: '',
  });

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.reg.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.dept.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const resultRows = useMemo(() => {
    const rows = [];
    for (const st of students) {
      for (const sem of semesters) {
        const res = computeSemesterResult({
          studentId: st.id,
          semesterId: sem.id,
          subjects,
          marks,
          gradingRules,
        });
        if (res) rows.push({ st, sem, res });
      }
    }
    return rows;
  }, [students, semesters, subjects, marks, gradingRules]);

  async function handleAddStudent(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await onAddStudent({
        name: newStudent.name.trim(),
        email: newStudent.email.trim().toLowerCase(),
        reg: newStudent.reg.trim(),
        dept: newStudent.dept.trim(),
        password: newStudent.password,
        year: 1,
      });
      setNewStudent({ name: '', email: '', reg: '', dept: 'Computer Science', password: '' });
    } catch (err) {
      setFormError(err.message || 'Failed to add student');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddTeacher(e) {
    e.preventDefault();
    setTeacherError('');
    setTeacherSubmitting(true);
    try {
      await onAddTeacher({
        name: newTeacher.name.trim(),
        email: newTeacher.email.trim().toLowerCase(),
        password: newTeacher.password,
      });
      setNewTeacher({ name: '', email: '', password: '' });
    } catch (err) {
      setTeacherError(err.message || 'Failed to add teacher');
    } finally {
      setTeacherSubmitting(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2 overflow-x-auto whitespace-nowrap">
        {ADMIN_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={
                active
                  ? 'px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer'
                  : 'px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] cursor-pointer hover:bg-[var(--secondary)]/50 transition-colors'
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Add Student (Users + Students)</h3>
            <form
              onSubmit={handleAddStudent}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end"
            >
              <input
                required
                placeholder="Full Name"
                value={newStudent.name}
                onChange={(e) => setNewStudent((prev) => ({ ...prev, name: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <input
                type="email"
                required
                placeholder="Email (Gmail)"
                value={newStudent.email}
                onChange={(e) => setNewStudent((prev) => ({ ...prev, email: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <input
                required
                placeholder="Register No"
                value={newStudent.reg}
                onChange={(e) => setNewStudent((prev) => ({ ...prev, reg: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <input
                required
                placeholder="Department"
                value={newStudent.dept}
                onChange={(e) => setNewStudent((prev) => ({ ...prev, dept: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6)"
                value={newStudent.password}
                onChange={(e) => setNewStudent((prev) => ({ ...prev, password: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-3 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Adding...' : 'Add Student'}
              </button>
            </form>
            {formError && (
              <p className="text-xs text-[var(--danger)] font-medium">{formError}</p>
            )}
          </div>

          <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 overflow-x-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Students ({filteredStudents.length})</h3>
              <input
                type="search"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search by name, register no, email..."
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs w-64"
              />
            </div>

            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                  <th className="py-2 px-3">Register No</th>
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Email</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--border)]">
                    <td className="py-2 px-3 font-mono text-xs">{s.reg}</td>
                    <td className="py-2 px-3">{s.name}</td>
                    <td className="py-2 px-3 text-xs text-[var(--muted-foreground)]">{s.email}</td>
                    <td className="py-2 px-3">{s.dept}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(s.id)}
                        className="px-2.5 py-1 rounded border border-[var(--danger)]/40 text-[var(--danger)] text-xs font-medium cursor-pointer hover:bg-[var(--danger)]/10 transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'teachers' && (
        <div className="space-y-4">
          <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Add Teacher Account</h3>
            <form
              onSubmit={handleAddTeacher}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
            >
              <input
                required
                placeholder="Full Name"
                value={newTeacher.name}
                onChange={(e) => setNewTeacher((prev) => ({ ...prev, name: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <input
                type="email"
                required
                placeholder="College Email"
                value={newTeacher.email}
                onChange={(e) => setNewTeacher((prev) => ({ ...prev, email: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6)"
                value={newTeacher.password}
                onChange={(e) => setNewTeacher((prev) => ({ ...prev, password: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs"
              />
              <button
                type="submit"
                disabled={teacherSubmitting}
                className="px-3 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {teacherSubmitting ? 'Adding...' : 'Add Teacher'}
              </button>
            </form>
            {teacherError && (
              <p className="text-xs text-[var(--danger)] font-medium">{teacherError}</p>
            )}
          </div>

          <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 overflow-x-auto">
            <h3 className="text-sm font-bold mb-3">Teachers ({teachers.length})</h3>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Email</th>
                  <th className="py-2 px-3">Role</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t) => (
                  <tr key={t.id} className="border-b border-[var(--border)]">
                    <td className="py-2 px-3">{t.name}</td>
                    <td className="py-2 px-3">{t.email}</td>
                    <td className="py-2 px-3 text-xs uppercase font-semibold text-[var(--primary)]">
                      Teacher
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTeacher(t.id)}
                        className="px-2.5 py-1 rounded border border-[var(--danger)]/40 text-[var(--danger)] text-xs font-medium cursor-pointer hover:bg-[var(--danger)]/10 transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'semesters' && (
        <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-bold mb-3">Semesters ({semesters.length})</h3>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                <th className="py-2 px-3">Number</th>
                <th className="py-2 px-3">Name</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {semesters.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border)]">
                  <td className="py-2 px-3">{s.number}</td>
                  <td className="py-2 px-3">{s.name}</td>
                  <td className="py-2 px-3">{s.active ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'subjects' && (
        <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-bold mb-3">Subjects ({subjects.length})</h3>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                <th className="py-2 px-3">Code</th>
                <th className="py-2 px-3">Subject</th>
                <th className="py-2 px-3">Semester</th>
                <th className="py-2 px-3">Max</th>
                <th className="py-2 px-3">Pass</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub) => {
                const sem = semesters.find((x) => x.id === sub.semesterId);
                return (
                  <tr key={sub.id} className="border-b border-[var(--border)]">
                    <td className="py-2 px-3 font-mono text-xs">{sub.code}</td>
                    <td className="py-2 px-3">{sub.name}</td>
                    <td className="py-2 px-3">{sem ? sem.name : ''}</td>
                    <td className="py-2 px-3">{sub.max}</td>
                    <td className="py-2 px-3">{sub.pass}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'grading' && (
        <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-bold mb-3">Grading Rules</h3>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                <th className="py-2 px-3">Grade</th>
                <th className="py-2 px-3">Range (%)</th>
                <th className="py-2 px-3">Description</th>
              </tr>
            </thead>
            <tbody>
              {gradingRules.map((r) => (
                <tr key={r.id} className="border-b border-[var(--border)]">
                  <td className="py-2 px-3 font-bold">{r.grade}</td>
                  <td className="py-2 px-3">
                    {r.min}% – {r.max}%
                  </td>
                  <td className="py-2 px-3">{r.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'results' && (
        <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-bold mb-3">
            Calculated Semester Results ({resultRows.length})
          </h3>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                <th className="py-2 px-3">Register No</th>
                <th className="py-2 px-3">Student</th>
                <th className="py-2 px-3">Semester</th>
                <th className="py-2 px-3">Total</th>
                <th className="py-2 px-3">%</th>
                <th className="py-2 px-3">Grade</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {resultRows.map(({ st, sem, res }) => (
                <tr key={`${st.id}-${sem.id}`} className="border-b border-[var(--border)]">
                  <td className="py-2 px-3 font-mono text-xs">{st.reg}</td>
                  <td className="py-2 px-3">{st.name}</td>
                  <td className="py-2 px-3">{sem.name}</td>
                  <td className="py-2 px-3">
                    {res.total} / {res.maxTotal}
                  </td>
                  <td className="py-2 px-3">{res.percentage}%</td>
                  <td className="py-2 px-3 font-bold">{res.grade}</td>
                  <td className="py-2 px-3">
                    <StatusBadge status={res.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
