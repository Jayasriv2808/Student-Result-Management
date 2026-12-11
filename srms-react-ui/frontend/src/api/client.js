const API_BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'srms_auth_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function login(role, email, password) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ role, email, password }),
  });
  setToken(data.token);
  return data.user;
}

export function fetchMe() {
  return request('/api/auth/me');
}

export function fetchBootstrap() {
  return request('/api/bootstrap');
}

export function createStudent(student) {
  return request('/api/students', {
    method: 'POST',
    body: JSON.stringify(student),
  });
}

export function deleteStudent(id) {
  return request(`/api/students/${id}`, {
    method: 'DELETE',
  });
}

export function createTeacher(teacher) {
  return request('/api/teachers', {
    method: 'POST',
    body: JSON.stringify(teacher),
  });
}

export function deleteTeacher(id) {
  return request(`/api/teachers/${id}`, {
    method: 'DELETE',
  });
}

export function updateMark(studentId, subjectId, score) {
  return request('/api/marks', {
    method: 'PUT',
    body: JSON.stringify({ studentId, subjectId, score }),
  });
}
