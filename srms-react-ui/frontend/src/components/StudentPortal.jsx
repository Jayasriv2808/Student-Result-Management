import { computeSemesterResult } from '../utils/results';
import StatusBadge from './StatusBadge';

export default function StudentPortal({
  students,
  activeStudentIndex,
  onChangeStudentIndex,
  semesters,
  subjects,
  marks,
  gradingRules,
}) {
  const student = students[activeStudentIndex] || students[0];

  if (!student) {
    return (
      <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 text-sm text-[var(--muted-foreground)]">
        Student profile not found.
      </div>
    );
  }

  const semesterResults = semesters
    .map((sem) => ({
      sem,
      res: computeSemesterResult({
        studentId: student.id,
        semesterId: sem.id,
        subjects,
        marks,
        gradingRules,
      }),
    }))
    .filter((item) => item.res !== null);

  return (
    <section className="space-y-4">
      <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{student.name}</h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Register No: {student.reg} | Department: {student.dept} | Year: {student.year}
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          {students.length > 1 && (
            <select
              value={activeStudentIndex}
              onChange={(e) => onChangeStudentIndex(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--content)] text-xs text-[var(--foreground)]"
            >
              {students.map((s, i) => (
                <option key={s.id} value={i}>
                  {s.name} ({s.reg})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-[var(--secondary)] text-[var(--secondary-foreground)] text-xs font-semibold cursor-pointer"
          >
            Print Report Card
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {semesterResults.length === 0 ? (
          <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 text-sm text-[var(--muted-foreground)]">
            No semester results published yet.
          </div>
        ) : (
          semesterResults.map(({ sem, res }) => (
            <div
              key={sem.id}
              className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{sem.name}</h3>
                <StatusBadge status={res.status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                  <div className="text-xs uppercase text-[var(--muted-foreground)]">Total Marks</div>
                  <div className="text-base font-bold mt-0.5">
                    {res.total} / {res.maxTotal}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                  <div className="text-xs uppercase text-[var(--muted-foreground)]">Percentage</div>
                  <div className="text-base font-bold mt-0.5">{res.percentage}%</div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                  <div className="text-xs uppercase text-[var(--muted-foreground)]">Grade</div>
                  <div className="text-base font-bold mt-0.5">{res.grade}</div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--content)] border border-[var(--border)]">
                  <div className="text-xs uppercase text-[var(--muted-foreground)]">Result</div>
                  <div className="text-base font-bold mt-0.5">{res.status}</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted-foreground)]">
                      <th className="py-2 px-3">Code</th>
                      <th className="py-2 px-3">Subject</th>
                      <th className="py-2 px-3">Max</th>
                      <th className="py-2 px-3">Pass</th>
                      <th className="py-2 px-3">Obtained</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {res.breakdown.map((b) => (
                      <tr key={b.id} className="border-b border-[var(--border)]">
                        <td className="py-2 px-3 font-mono text-xs">{b.code}</td>
                        <td className="py-2 px-3">{b.name}</td>
                        <td className="py-2 px-3">{b.max}</td>
                        <td className="py-2 px-3">{b.pass}</td>
                        <td className="py-2 px-3 font-bold">{b.obtained}</td>
                        <td className="py-2 px-3">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
