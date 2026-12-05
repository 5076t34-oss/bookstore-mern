import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

/**
 * Wrap a page that needs a logged-in user (or an admin with `admin`).
 * Not logged in → send to /login and come back here afterwards.
 * NOTE: this only hides pages. The real protection is on the server, which checks every request.
 */
export default function RequireAuth({ admin = false, children }) {
  const { user, status, isAdmin } = useAuth();
  const location = useLocation();

  if (status === 'checking') return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && !isAdmin) {
    return (
      <section>
        <h1>Not allowed</h1>
        <p className="muted">This page is only for administrators.</p>
      </section>
    );
  }
  return children;
}
