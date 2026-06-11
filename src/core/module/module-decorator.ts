import type { Token } from '../di/types';

// ─────────────────────────────────────────────────────────────
// @Module — декоратор модуля, аналог Nest.js @Module().
//
// Метаданные хранят:
//   imports    — другие модули, чьи exports нужны этому модулю
//   controllers — контроллеры для регистрации маршрутов
//   providers   — классы и токены для DI-контейнера
//   exports     — токены, доступные импортирующим модулям
// ─────────────────────────────────────────────────────────────

export interface ModuleMetadata {
  imports?: Function[];
  controllers?: Function[];
  providers?: (Function | { provide: Token; useClass: Function })[];
  exports?: Token[];
}

export function Module(metadata: ModuleMetadata): ClassDecorator {
  return (target: Function): void => {
    Reflect.defineMetadata('module:imports', metadata.imports ?? [], target);
    Reflect.defineMetadata(
      'module:controllers',
      metadata.controllers ?? [],
      target,
    );
    Reflect.defineMetadata(
      'module:providers',
      metadata.providers ?? [],
      target,
    );
    Reflect.defineMetadata('module:exports', metadata.exports ?? [], target);
  };
}
