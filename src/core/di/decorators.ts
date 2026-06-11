import type { Token } from './types';
import { METADATA_KEYS } from './types';

// ─────────────────────────────────────────────────────────────
// @Injectable() — помечает класс как управляемый IoC-контейнером.
// Контейнер проверяет наличие этого флага при resolve().
// ─────────────────────────────────────────────────────────────
export function Injectable(): ClassDecorator {
  return (target: Function): void => {
    Reflect.defineMetadata(METADATA_KEYS.INJECTABLE, true, target);
  };
}

// ─────────────────────────────────────────────────────────────
// @Inject(token) — переопределяет токен для конкретного параметра.
// Необходим для интерфейсов: @Inject('IUserRepository') repo: IUserRepository
// ─────────────────────────────────────────────────────────────
export function Inject(token: Token): ParameterDecorator {
  return (
    target: Object,
    _propertyKey: string | symbol | undefined,
    parameterIndex: number,
  ): void => {
    const existing: Record<number, Token> =
      Reflect.getMetadata(METADATA_KEYS.INJECT, target) ?? {};
    existing[parameterIndex] = token;
    Reflect.defineMetadata(METADATA_KEYS.INJECT, existing, target);
  };
}

// ─────────────────────────────────────────────────────────────
// @Optional() — помечает зависимость как необязательную.
// Контейнер подставит undefined, если токен не зарегистрирован.
// ─────────────────────────────────────────────────────────────
export function Optional(): ParameterDecorator {
  return (
    target: Object,
    _propertyKey: string | symbol | undefined,
    parameterIndex: number,
  ): void => {
    const existing: Record<number, boolean> =
      Reflect.getMetadata(METADATA_KEYS.OPTIONAL, target) ?? {};
    existing[parameterIndex] = true;
    Reflect.defineMetadata(METADATA_KEYS.OPTIONAL, existing, target);
  };
}
