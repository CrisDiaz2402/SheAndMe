interface ErrorBannerProps {
  readonly title: string;
  readonly message: string;
  readonly onRetry?: () => void;
}

export function ErrorBanner({ title, message, onRetry }: ErrorBannerProps) {
  return (
    <div role="alert" className="mx-auto flex h-full max-w-md flex-col justify-center p-6">
      <h2 className="font-pen text-5xl text-ink">{title}</h2>
      <p className="mt-3 text-base text-ink-soft">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 min-h-12 cursor-pointer self-start bg-red px-6 text-base font-semibold text-ink transition-colors hover:bg-red-dark active:bg-red-dark"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
