import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resolveRouteAccess } from '../utils/routeAccess';

export default function ProtectedRoute({ children }) {
  const { loading, hasProfiles, isAuthenticated, isLocked } = useAuth();
  const status = resolveRouteAccess({
    loading,
    hasProfiles,
    isAuthenticated,
    isLocked,
  });

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dg-bg text-sm text-dg-muted">
        Loading DayGrid...
      </div>
    );
  }

  if (status === 'redirect-register') {
    return <Navigate to="/register" replace />;
  }

  if (status === 'redirect-login') {
    return <Navigate to="/login" replace />;
  }

  return children;
}
