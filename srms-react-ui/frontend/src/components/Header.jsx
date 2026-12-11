export default function Header({ user, onLogout }) {
  const roleLabel =
    user?.role === 'admin'
      ? 'Admin Portal'
      : user?.role === 'teacher'
      ? 'Teacher Portal'
      : user?.role === 'student'
      ? 'Student Portal'
      : '';

  return (
    <header className="sticky top-0 z-20 bg-[var(--card)] border-b border-[var(--border)] px-4 py-3 no-print">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-base text-[var(--primary)]">SRMS</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] font-medium">
            Student Result Management System
          </span>
        </div>

        {user && (
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {user.name}
            </span>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] font-semibold">
              {roleLabel}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] text-[var(--foreground)] cursor-pointer hover:bg-[var(--secondary)]/60 transition-colors"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
