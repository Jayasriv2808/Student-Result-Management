/**
 * Computes semester totals, percentage, grade, overall status, and subject breakdown
 * for a given student and semester. Returns null when no marks are entered yet.
 */
export function computeSemesterResult({
  studentId,
  semesterId,
  subjects,
  marks,
  gradingRules,
}) {
  const subs = subjects.filter((s) => s.semesterId === semesterId);
  const studentMarks = marks[studentId] || {};
  const entered = subs.filter((s) => studentMarks[s.id] !== undefined);
  if (entered.length === 0) return null;

  let total = 0;
  let maxTotal = 0;
  let failedAny = false;

  const breakdown = entered.map((s) => {
    const obtained = Number(studentMarks[s.id]);
    total += obtained;
    maxTotal += s.max;
    const pass = obtained >= s.pass;
    if (!pass) failedAny = true;
    return { ...s, obtained, status: pass ? 'PASS' : 'FAIL' };
  });

  const percentage = maxTotal > 0 ? Number(((total / maxTotal) * 100).toFixed(2)) : 0;
  const status = failedAny ? 'REAPPEAR' : 'PASS';
  let grade = 'F';

  if (status === 'PASS') {
    const rule = [...gradingRules]
      .sort((a, b) => b.min - a.min)
      .find((r) => percentage >= r.min && percentage <= r.max);
    grade = rule ? rule.grade : 'PASS';
  }

  return { total, maxTotal, percentage, grade, status, breakdown };
}
