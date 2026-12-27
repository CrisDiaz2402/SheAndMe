import type { AppContainer } from '@app/container';
import { DependenciesProvider } from './context/DependenciesContext';
import { AppRouter } from './router/AppRouter';

interface AppProps {
  readonly container: AppContainer;
}

export function App({ container }: AppProps) {
  return (
    <DependenciesProvider container={container}>
      <AppRouter />
    </DependenciesProvider>
  );
}
