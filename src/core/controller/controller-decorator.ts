import { METADATA_KEYS } from '../di/types';

// ─────────────────────────────────────────────────────────────
// @Controller(pathPrefix) — помечает класс как HTTP-контроллер.
// Сохраняет базовый путь и помечает класс как @Injectable.
//
// Пример: @Controller('/users') → все методы внутри /users/*
// ─────────────────────────────────────────────────────────────
export function Controller(path: string): ClassDecorator {
  return (target: Function): void => {
    Reflect.defineMetadata('controller:path', path, target);
    // Контроллер тоже управляется DI-контейнером
    Reflect.defineMetadata(METADATA_KEYS.INJECTABLE, true, target);
  };
}
