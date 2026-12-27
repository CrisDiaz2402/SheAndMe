import { Delete } from 'lucide-react';

interface NumericKeypadProps {
  readonly isCodeComplete: boolean;
  readonly isDisabled: boolean;
  readonly isSubmitting: boolean;
  readonly onDigitPress: (digit: string) => void;
  readonly onDelete: () => void;
  readonly onSubmit: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

const KEY =
  'flex h-15 cursor-pointer items-center justify-center text-2xl font-medium tabular-nums text-ink transition-colors disabled:cursor-default disabled:opacity-45 short:h-13';
const PLAIN_KEY = `${KEY} bg-black/35 hover:bg-black/60 active:bg-black`;

export function NumericKeypad({
  isCodeComplete,
  isDisabled,
  isSubmitting,
  onDigitPress,
  onDelete,
  onSubmit,
}: NumericKeypadProps) {
  const renderDigit = (digit: string) => (
    <button
      key={digit}
      type="button"
      disabled={isDisabled}
      onClick={() => onDigitPress(digit)}
      className={PLAIN_KEY}
    >
      {digit}
    </button>
  );

  return (
    <div className="grid touch-manipulation grid-cols-3 gap-2" role="group" aria-label="Teclado numérico">
      {DIGITS.map(renderDigit)}
      <button
        type="button"
        disabled={isDisabled}
        onClick={onDelete}
        aria-label="Borrar último dígito"
        className={PLAIN_KEY}
      >
        <Delete size={24} aria-hidden="true" />
      </button>
      {renderDigit('0')}
      <button
        type="button"
        onClick={onSubmit}
        disabled={!isCodeComplete || isDisabled}
        aria-label={isSubmitting ? 'Verificando' : undefined}
        className={`${KEY} bg-red !text-lg hover:bg-red-dark active:bg-red-dark`}
      >
        {isSubmitting ? '…' : 'Entrar'}
      </button>
    </div>
  );
}
