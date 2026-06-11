// ─────────────────────────────────────────────────────────────
// Token — уникальный идентификатор для регистрации в контейнере.
// Строка используется для интерфейсов (TS-интерфейсы стираются),
// symbol — для внутренних токенов, Function — для классов.
// ─────────────────────────────────────────────────────────────
export type Token = string | symbol | Function;

// ─────────────────────────────────────────────────────────────
// Provider — способы регистрации зависимости в контейнере.
// Аналог Nest.js providers: useClass, useValue, useFactory.
// ─────────────────────────────────────────────────────────────
export type Provider =
  | ClassProvider
  | ValueProvider
  | FactoryProvider;

export interface ClassProvider {
  provide: Token;
  useClass: Function;
}

export interface ValueProvider {
  provide: Token;
  useValue: unknown;
}

export interface FactoryProvider {
  provide: Token;
  useFactory: (...args: unknown[]) => unknown;
  inject?: Token[];
}

// ─────────────────────────────────────────────────────────────
// Metadata keys — единое место для ключей reflect-metadata.
// ─────────────────────────────────────────────────────────────
export const METADATA_KEYS = {
  INJECTABLE: 'di:injectable',
  INJECT: 'di:inject',
  OPTIONAL: 'di:optional',
  PARAM_TYPES: 'design:paramtypes',
} as const;
