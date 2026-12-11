import { useState } from 'react';

const LOGIN_ROLES = [
  { id: 'student', label: 'Student Login', emailLabel: 'Registered Student Email' },
  { id: 'teacher', label: 'Teacher Login', emailLabel: 'Registered College Email' },
  { id: 'admin', label: 'Admin Login', emailLabel: 'Authorized Admin Email' },
];

export default function LoginScreen({ onLogin }) {
  const [loginRole, setLoginRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activeRole = LOGIN_ROLES.find((r) => r.id === loginRole) || LOGIN_ROLES[0];

  function handleRoleChange(role) {
    setLoginRole(role);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await onLogin({ role: loginRole, email: normalizedEmail, password });
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-md mx-auto bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-6 space-y-5 shadow-sm">
      <div>
        <h1 className="text-lg font-bold text-[var(--primary)]">Student Result System</h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
          Sign in to access your portal
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {LOGIN_ROLES.map((role) => {
          const active = loginRole === role.id;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => handleRoleChange(role.id)}
              className={
                active
                  ? 'px-2.5 py-2 rounded-lg text-xs font-semibold border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer'
                  : 'px-2.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] text-[var(--foreground)] cursor-pointer hover:bg-[var(--secondary)]/50 transition-colors'
              }
            >
              {role.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-[var(--error)]/15 text-[var(--error)] text-xs font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted-foreground)]">
            {activeRole.emailLabel}
          </label>
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--content)] text-sm text-[var(--foreground)]"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted-foreground)]">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 pr-14 rounded-lg border border-[var(--border)] bg-[var(--content)] text-sm text-[var(--foreground)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 rounded text-xs font-semibold text-[var(--primary)] hover:bg-[var(--secondary)]/60 cursor-pointer"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-semibold cursor-pointer hover:opacity-95 transition-opacity disabled:opacity-60"
        >
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>
    </section>
  );
}
