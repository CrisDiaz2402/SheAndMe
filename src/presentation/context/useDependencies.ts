import { useContext } from 'react';
import type { AppContainer } from '@app/container';
import { DependenciesContext } from './dependenciesContextInstance';

export function useDependencies(): AppContainer {
  const context = useContext(DependenciesContext);
  if (!context) {
    throw new Error('useDependencies debe usarse dentro de DependenciesProvider.');
  }
  return context;
}
