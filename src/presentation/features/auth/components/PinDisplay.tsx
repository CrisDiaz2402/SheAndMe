interface PinDisplayProps {
  readonly enteredLength: number;
  readonly requiredLength: number;
  readonly isWrongCode: boolean;
}

export function PinDisplay({ enteredLength, requiredLength, isWrongCode }: PinDisplayProps) {
  return (
    <div className="mt-5">
      <span className="sr-only">
        {enteredLength} de {requiredLength} dígitos ingresados
      </span>
      <div
        aria-hidden="true"
        className={`flex flex-wrap gap-2.5 ${isWrongCode ? 'animate-shake' : ''}`}
      >
        {Array.from({ length: requiredLength }, (_, index) => (
          <span
            key={index}
            className={`h-4 w-4 rounded-full border-2 transition-colors ${
              isWrongCode
                ? 'border-red-light'
                : enteredLength > index
                  ? 'border-ink bg-ink'
                  : 'border-ink-soft'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
