import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { isSingleDigit } from '@domain/entities/AccessCode';
import { NumericKeypad } from '../components/NumericKeypad';
import { PinDisplay } from '../components/PinDisplay';

interface LoginPageProps {
  readonly codeLength: number;
  readonly enteredLength: number;
  readonly isCodeComplete: boolean;
  readonly isWrongCode: boolean;
  readonly isDisabled: boolean;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly sessionExpiredNotice: string | null;
  readonly onDigitPress: (digit: string) => void;
  readonly onDelete: () => void;
  readonly onSubmit: () => void;
}

export function LoginPage({
  codeLength,
  enteredLength,
  isCodeComplete,
  isWrongCode,
  isDisabled,
  isSubmitting,
  errorMessage,
  sessionExpiredNotice,
  onDigitPress,
  onDelete,
  onSubmit,
}: LoginPageProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isDisabled || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (isSingleDigit(event.key)) {
        onDigitPress(event.key);
        return;
      }
      if (event.key === 'Backspace') {
        onDelete();
        return;
      }
      if (event.key === 'Enter' && isCodeComplete) {
        onSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCodeComplete, isDisabled, onDelete, onDigitPress, onSubmit]);

  return (
    <main className="cloth cloth-hinge relative flex min-h-dvh flex-col justify-center py-5 pr-5 pl-10 short:py-3">
      <div aria-hidden="true" className="ribbon-tail absolute top-0 right-8 h-24 w-9 short:h-16" />

      <section
        aria-labelledby="login-heading"
        className="mx-auto w-full max-w-sm short:grid short:max-w-3xl short:grid-cols-2 short:items-center short:gap-x-10"
      >
        <div>
          <h1 id="login-heading" className="font-pen max-w-[80%] text-6xl leading-[0.8] text-ink">
            Nuestra historia
          </h1>
          <p className="mt-3 text-base text-ink-soft">Escribe el código para abrir el álbum.</p>

          <PinDisplay
            enteredLength={enteredLength}
            requiredLength={codeLength}
            isWrongCode={isWrongCode}
          />

          {/* Fixed height: the keypad must not jump under the finger. */}
          <div className="flex min-h-12 items-center text-sm text-ink">
            {errorMessage ? (
              <p role="alert" className="flex items-center gap-2 font-medium">
                <AlertCircle size={18} className="flex-shrink-0" aria-hidden="true" />
                {errorMessage}
              </p>
            ) : (
              sessionExpiredNotice && <p role="status">{sessionExpiredNotice}</p>
            )}
          </div>
        </div>

        <NumericKeypad
          isCodeComplete={isCodeComplete}
          isDisabled={isDisabled}
          isSubmitting={isSubmitting}
          onDigitPress={onDigitPress}
          onDelete={onDelete}
          onSubmit={onSubmit}
        />
      </section>
    </main>
  );
}
