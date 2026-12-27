import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { sanitizeRedirectPath } from '@domain/value-objects/NavigationSection';
import { LoadingScreen } from '@presentation/shared/components/LoadingScreen';

interface PublicOnlyRouteProps {
  readonly isCheckingSession: boolean;
  readonly isAuthenticated: boolean;
}

interface RedirectState {
  readonly from?: unknown;
}

export function PublicOnlyRoute({ isCheckingSession, isAuthenticated }: PublicOnlyRouteProps) {
  const location = useLocation();

  if (isCheckingSession) {
    return (
      <main className="cloth flex min-h-dvh items-center justify-center">
        <LoadingScreen />
      </main>
    );
  }

  if (isAuthenticated) {
    const state = location.state as RedirectState | null;
    return <Navigate to={sanitizeRedirectPath(state?.from)} replace />;
  }

  return <Outlet />;
}
