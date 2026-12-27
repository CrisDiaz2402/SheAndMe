import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createAppContainer } from '@app/container';
import { App } from '@presentation/App';
import { ErrorBanner } from '@presentation/shared/components/ErrorBanner';
import '@presentation/styles/index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontró el elemento raíz #root en index.html.');
}

const root = createRoot(rootElement);

try {
  const container = createAppContainer(import.meta.env);
  root.render(
    <StrictMode>
      <App container={container} />
    </StrictMode>,
  );
} catch (error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : 'No se pudo inicializar la configuración de la aplicación.';

  root.render(
    <StrictMode>
      <main className="cloth flex min-h-dvh items-center justify-center px-4">
        <ErrorBanner title="Configuración incompleta" message={message} />
      </main>
    </StrictMode>,
  );
}
