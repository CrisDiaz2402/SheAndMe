import type { ReactNode } from 'react';
import type { AppContainer } from '@app/container';
import { DependenciesContext } from './dependenciesContextInstance';

interface DependenciesProviderProps {
  readonly container: AppContainer;
  readonly children: ReactNode;
}

export function DependenciesProvider({ container, children }: DependenciesProviderProps) {
  return (
    <DependenciesContext.Provider value={container}>{children}</DependenciesContext.Provider>
  );
}
