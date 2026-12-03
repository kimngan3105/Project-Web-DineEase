import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Guards pages that require login. If not logged in, redirects to /login and remembers the page the user wanted (state.from)
 * so they return to the right place after logging in. Note: this only hides the UI, real security lives in the backend.
 */
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
