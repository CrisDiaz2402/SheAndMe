import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { sanitizeRedirectPath } from '@domain/value-objects/NavigationSection';
import { LoadingScreen } from '@presentation/shared/components/LoadingScreen';

interface ProtectedRouteProps {
  readonly isCheckingSession: boolean;
  readonly isAuthenticated: boolean;
}

export function ProtectedRoute({ isCheckingSession, isAuthenticated }: ProtectedRouteProps) {
  const location = useLocation();

  if (isCheckingSession) {
    return (
      <main className="cloth flex min-h-dvh items-center justify-center">
        <LoadingScreen />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: sanitizeRedirectPath(location.pathname) }}
      />
    );
  }

  return <Outlet />;
}
