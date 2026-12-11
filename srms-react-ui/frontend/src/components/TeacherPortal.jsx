import { useEffect, useMemo, useState } from 'react';
import { computeSemesterResult } from '../utils/results';
import StatusBadge from './StatusBadge';

export default function TeacherPortal({
  students,
  semesters,
  subjects,
  gradingRules,
  marks,
  onUpdateMark,
}) {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? 1);
  const [selectedSemesterId, setSelectedSemesterId] = useState(semesters[0]?.id ?? 1);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    if (!saveMessage) return undefined;
    const timer = setTimeout(() => setSaveMessage(''), 2500);
    return () => clearTimeout(timer);
  }, [saveMessage]);

  const semesterSubjects = useMemo(
    () => subjects.filter((s) => s.semesterId === selectedSemesterId),
    [subjects, selectedSemesterId]
  );

  const studentMarks = marks[selectedStudentId] || {};

  const missingCount = useMemo(
    () => semesterSubjects.filter((s) => studentMarks[s.id] === undefined).length,
    [semesterSubjects, studentMarks]
  );

  const resultPreview = useMemo(
    () =>
      computeSemesterResult({
        studentId: selectedStudentId,
        semesterId: selectedSemesterId,
        subjects,
        marks,
        gradingRules,
      }),
    [selectedStudentId, selectedSemesterId, subjects, marks, gradingRules]
  );

  function handleSave() {
    setSaveMessage('Saved to database & recalculated semester result!');
  }

  return (
    <section className="space-y-4">
      <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Enter / Update Subject Marks</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Pass mark is 50 / 100. Failing any subject marks the semester as REAPPEAR.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted-foreground)]">
              Student
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-sm text-[var(--foreground)]"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.reg} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted-foreground)]">
              Semester
            </label>
            <select
              value={selectedSemesterId}
              onChange={(e) => setSelectedSemesterId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-sm text-[var(--foreground)]"
            >
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {missingCount > 0 && (
          <div className="px-3 py-2 rounded-lg bg-[var(--warning)]/15 text-[var(--warning)] text-xs font-medium">
            {missingCount} subject{missingCount > 1 ? 's' : ''} missing marks for this semester.
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Subject</th>
                <th className="py-2.5 px-3">Max</th>
                <th className="py-2.5 px-3">Pass</th>
                <th className="py-2.5 px-3">Marks Obtained</th>
                <th className="py-2.5 px-3">Subject Status</th>
              </tr>
            </thead>
            <tbody>
              {semesterSubjects.map((sub) => {
                const rawVal = studentMarks[sub.id];
                const hasVal = rawVal !== undefined && rawVal !== '';
                const pass = hasVal && Number(rawVal) >= sub.pass;

                return (
                  <tr key={sub.id} className="border-b border-[var(--border)]">
                    <td className="py-2.5 px-3 font-mono text-xs">{sub.code}</td>
                    <td className="py-2.5 px-3">{sub.name}</td>
                    <td className="py-2.5 px-3">{sub.max}</td>
                    <td className="py-2.5 px-3">{sub.pass}</td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        min={0}
                        max={sub.max}
                        value={hasVal ? rawVal : ''}
                        onChange={(e) => onUpdateMark(selectedStudentId, sub, e.target.value)}
                        className="w-24 px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--content)] text-sm"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      {hasVal ? (
                        <StatusBadge status={pass ? 'PASS' : 'FAIL'} />
                      ) : (
                        <span className="text-xs text-[var(--muted-foreground)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          <span className="text-xs font-medium text-[var(--success)]">{saveMessage}</span>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-semibold cursor-pointer"
          >
            Save Marks &amp; Recalculate Result
          </button>
        </div>
      </div>

      {/* Live Calculated Result Card */}
      <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold">Calculated Semester Result Preview</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {!resultPreview ? (
            <p className="text-xs text-[var(--muted-foreground)] col-span-full">
              Enter marks above to preview the calculated semester result.
            </p>
          ) : (
            <>
              <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                <div className="text-xs uppercase text-[var(--muted-foreground)]">Total Marks</div>
                <div className="text-lg font-bold mt-0.5">
                  {resultPreview.total} / {resultPreview.maxTotal}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                <div className="text-xs uppercase text-[var(--muted-foreground)]">Percentage</div>
                <div className="text-lg font-bold mt-0.5">{resultPreview.percentage}%</div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                <div className="text-xs uppercase text-[var(--muted-foreground)]">Grade</div>
                <div className="text-lg font-bold mt-0.5">{resultPreview.grade}</div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                <div className="text-xs uppercase text-[var(--muted-foreground)]">
                  Overall Status
                </div>
                <div className="mt-1">
                  <StatusBadge status={resultPreview.status} />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
