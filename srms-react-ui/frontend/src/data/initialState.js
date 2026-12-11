export const INITIAL_SEMESTERS = [
  { id: 1, name: 'Semester 1', number: 1, active: true },
  { id: 2, name: 'Semester 2', number: 2, active: true },
];

export const INITIAL_STUDENTS = [
  {
    id: 1,
    name: 'Arjun Kumar',
    email: 'arjun@gmail.com',
    reg: 'REG2026001',
    dept: 'Computer Science',
    year: 1,
  },
  {
    id: 2,
    name: 'Priya Sharma',
    email: 'priya@gmail.com',
    reg: 'REG2026002',
    dept: 'Computer Science',
    year: 1,
  },
];

export const INITIAL_TEACHERS = [
  { id: 1, name: 'Prof. Sarah Jenkins', email: 'teacher@school.edu' },
];

export const INITIAL_SUBJECTS = [
  { id: 1, code: 'CS101', name: 'Mathematics I', semesterId: 1, max: 100, pass: 50 },
  { id: 2, code: 'CS102', name: 'Programming in C', semesterId: 1, max: 100, pass: 50 },
  { id: 3, code: 'CS103', name: 'Digital Logic', semesterId: 1, max: 100, pass: 50 },
  { id: 4, code: 'CS201', name: 'Data Structures', semesterId: 2, max: 100, pass: 50 },
  { id: 5, code: 'CS202', name: 'Database Systems', semesterId: 2, max: 100, pass: 50 },
  { id: 6, code: 'CS203', name: 'Web Technologies', semesterId: 2, max: 100, pass: 50 },
];

export const INITIAL_GRADING_RULES = [
  { id: 1, grade: 'A+', min: 90, max: 100, desc: 'Outstanding' },
  { id: 2, grade: 'A', min: 80, max: 89.99, desc: 'Excellent' },
  { id: 3, grade: 'B', min: 70, max: 79.99, desc: 'Very Good' },
  { id: 4, grade: 'C', min: 60, max: 69.99, desc: 'Good' },
  { id: 5, grade: 'D', min: 50, max: 59.99, desc: 'Pass' },
  { id: 6, grade: 'F', min: 0, max: 49.99, desc: 'Reappear' },
];

export const INITIAL_MARKS = {
  1: { 1: 88, 2: 92, 3: 79, 4: 85, 5: 90, 6: 81 },
  2: { 1: 91, 2: 84, 3: 42 },
};
