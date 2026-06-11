import type { ClassProvider, FactoryProvider, Provider, ValueProvider } from './types';

// ─────────────────────────────────────────────────────────────
// Type guards для различения типов Provider.
// Решение через discriminated union по наличию полей.
// ─────────────────────────────────────────────────────────────

export function isClassProvider(provider: Provider): provider is ClassProvider {
  return 'useClass' in provider;
}

export function isValueProvider(provider: Provider): provider is ValueProvider {
  return 'useValue' in provider;
}

export function isFactoryProvider(provider: Provider): provider is FactoryProvider {
  return 'useFactory' in provider;
}
