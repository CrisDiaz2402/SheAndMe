import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessCode } from '@domain/entities/AccessCode';
import { useDependencies } from '@presentation/context/useDependencies';

const SESSION_RECHECK_INTERVAL_MS = 30_000;
const WRONG_CODE_SHAKE_MS = 600;
const SESSION_EXPIRED_MESSAGE = 'Tu sesión expiró por seguridad. Ingresa el código nuevamente.';

function formatInvalidCodeMessage(remainingAttempts: number): string {
  if (remainingAttempts === 1) {
    return 'Código incorrecto. Te queda 1 intento antes del bloqueo temporal.';
  }
  return `Código incorrecto. Te quedan ${remainingAttempts} intentos.`;
}

function formatLockoutMessage(seconds: number): string {
  return `Demasiados intentos fallidos. Espera ${seconds}s para volver a intentar.`;
}

export function useAuth() {
  const { useCases } = useDependencies();
  const requiredLength = useCases.authenticateWithCode.getRequiredCodeLength();

  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accessCode, setAccessCode] = useState<AccessCode>(() => AccessCode.empty(requiredLength));
  const [isWrongCode, setIsWrongCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(() =>
    useCases.authenticateWithCode.getLockoutSeconds(),
  );
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  const shakeTimerRef = useRef<number | null>(null);

  const clearShakeTimer = useCallback(() => {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
  }, []);

  const triggerShake = useCallback(() => {
    clearShakeTimer();
    setIsWrongCode(true);
    shakeTimerRef.current = window.setTimeout(() => {
      setIsWrongCode(false);
      shakeTimerRef.current = null;
    }, WRONG_CODE_SHAKE_MS);
  }, [clearShakeTimer]);

  useEffect(() => clearShakeTimer, [clearShakeTimer]);

  // Initial fail-closed session verification
  useEffect(() => {
    let isCancelled = false;

    useCases.checkAuthSession
      .execute()
      .then((valid) => {
        if (!isCancelled) {
          setIsAuthenticated(valid);
          setIsCheckingSession(false);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setIsAuthenticated(false);
          setIsCheckingSession(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [useCases.checkAuthSession]);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      const remaining = useCases.authenticateWithCode.getLockoutSeconds();
      setLockoutSeconds(remaining);
      if (remaining <= 0) {
        setErrorMessage(null);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [lockoutSeconds, useCases.authenticateWithCode]);

  // Continuous session verification and inactivity tracking while authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let isCancelled = false;

    const verifySession = () => {
      useCases.checkAuthSession
        .execute()
        .then((valid) => {
          if (!isCancelled && !valid) {
            setIsAuthenticated(false);
            setSessionExpiredNotice(SESSION_EXPIRED_MESSAGE);
          }
        })
        .catch(() => {
          if (!isCancelled) {
            setIsAuthenticated(false);
            setSessionExpiredNotice(SESSION_EXPIRED_MESSAGE);
          }
        });
    };

    const handleActivity = () => {
      void useCases.touchAuthSession.execute();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        verifySession();
      }
    };

    const intervalId = window.setInterval(verifySession, SESSION_RECHECK_INTERVAL_MS);
    window.addEventListener('pointerdown', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity, { passive: true });
    window.addEventListener('storage', verifySession);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('pointerdown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('storage', verifySession);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, useCases.checkAuthSession, useCases.touchAuthSession]);

  const appendDigit = useCallback(
    (digit: string) => {
      if (isSubmitting || lockoutSeconds > 0) {
        return;
      }
      setAccessCode((current) => current.appendDigit(digit));
      setIsWrongCode(false);
      setSessionExpiredNotice(null);
    },
    [isSubmitting, lockoutSeconds],
  );

  const removeLastDigit = useCallback(() => {
    if (isSubmitting || lockoutSeconds > 0) {
      return;
    }
    setAccessCode((current) => current.removeLastDigit());
    setIsWrongCode(false);
  }, [isSubmitting, lockoutSeconds]);

  const submitCode = useCallback(async () => {
    if (isSubmitting || lockoutSeconds > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await useCases.authenticateWithCode.execute(accessCode.value);
      if (result.authenticated) {
        clearShakeTimer();
        setIsWrongCode(false);
        setErrorMessage(null);
        setSessionExpiredNotice(null);
        setLockoutSeconds(0);
        setAccessCode(AccessCode.empty(requiredLength));
        setIsAuthenticated(true);
        return;
      }

      if (result.reason === 'LOCKED_OUT') {
        setAccessCode(AccessCode.empty(requiredLength));
        setLockoutSeconds(result.retryAfterSeconds);
        setErrorMessage(formatLockoutMessage(result.retryAfterSeconds));
        triggerShake();
        return;
      }

      if (result.reason === 'INVALID_CODE') {
        setAccessCode(AccessCode.empty(requiredLength));
        setErrorMessage(formatInvalidCodeMessage(result.remainingAttempts));
        triggerShake();
      }
    } catch {
      setAccessCode(AccessCode.empty(requiredLength));
      setErrorMessage('No se pudo verificar el código en este momento.');
    } finally {
      setIsSubmitting(false);
    }
  }, [
    accessCode.value,
    clearShakeTimer,
    isSubmitting,
    lockoutSeconds,
    requiredLength,
    triggerShake,
    useCases.authenticateWithCode,
  ]);

  const logout = useCallback(() => {
    clearShakeTimer();
    useCases.logoutSession.execute();
    setIsAuthenticated(false);
    setAccessCode(AccessCode.empty(requiredLength));
    setIsWrongCode(false);
    setErrorMessage(null);
    setSessionExpiredNotice(null);
    setLockoutSeconds(useCases.authenticateWithCode.getLockoutSeconds());
  }, [clearShakeTimer, requiredLength, useCases.authenticateWithCode, useCases.logoutSession]);

  const displayedError =
    lockoutSeconds > 0 ? formatLockoutMessage(lockoutSeconds) : errorMessage;

  return {
    isCheckingSession,
    isAuthenticated,
    isSubmitting,
    code: accessCode.value,
    codeLength: accessCode.requiredLength,
    isCodeComplete: accessCode.isComplete(),
    isWrongCode,
    errorMessage: displayedError,
    lockoutSeconds,
    sessionExpiredNotice,
    appendDigit,
    removeLastDigit,
    submitCode,
    logout,
  };
}
