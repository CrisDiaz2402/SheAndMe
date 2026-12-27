import { createContext } from 'react';
import type { AppContainer } from '@app/container';

export const DependenciesContext = createContext<AppContainer | null>(null);
