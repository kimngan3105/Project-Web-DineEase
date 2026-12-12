import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import EmptyState from './EmptyState.jsx';
import { LinkButton } from './Button.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) {
    return (
      <EmptyState
        title="This page is not for your account"
        hint="Sign in with an account that has access, or go back to the home page."
        action={<LinkButton to="/">Back to home</LinkButton>}
      />
    );
  }
  return children;
}
