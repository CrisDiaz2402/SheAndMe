import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SECTION_PATHS } from '@domain/value-objects/NavigationSection';
import { useDependencies } from '@presentation/context/useDependencies';
import { LoginPage } from '@presentation/features/auth/pages/LoginPage';
import { AlbumShell } from '@presentation/features/shell/AlbumShell';
import { useAuth } from '@presentation/hooks/useAuth';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';

export function AppRouter() {
  const { config } = useDependencies();
  const auth = useAuth();

  useEffect(() => {
    document.title = auth.isAuthenticated
      ? `Nuestro álbum | ${config.brandName}`
      : `Acceso | ${config.brandName}`;
  }, [auth.isAuthenticated, config.brandName]);

  const fallbackPath = auth.isAuthenticated ? SECTION_PATHS.album : '/login';

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <PublicOnlyRoute
              isCheckingSession={auth.isCheckingSession}
              isAuthenticated={auth.isAuthenticated}
            />
          }
        >
          <Route
            path="/login"
            element={
              <LoginPage
                codeLength={auth.codeLength}
                enteredLength={auth.code.length}
                isCodeComplete={auth.isCodeComplete}
                isWrongCode={auth.isWrongCode}
                isDisabled={auth.isSubmitting || auth.lockoutSeconds > 0}
                isSubmitting={auth.isSubmitting}
                errorMessage={auth.errorMessage}
                sessionExpiredNotice={auth.sessionExpiredNotice}
                onDigitPress={auth.appendDigit}
                onDelete={auth.removeLastDigit}
                onSubmit={() => {
                  void auth.submitCode();
                }}
              />
            }
          />
        </Route>

        <Route
          element={
            <ProtectedRoute
              isCheckingSession={auth.isCheckingSession}
              isAuthenticated={auth.isAuthenticated}
            />
          }
        >
          <Route element={<AlbumShell onLogout={auth.logout} />}>
            <Route path={SECTION_PATHS.album} element={null} />
            <Route path={SECTION_PATHS.music} element={null} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to={fallbackPath} replace />} />
        <Route path="*" element={<Navigate to={fallbackPath} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
