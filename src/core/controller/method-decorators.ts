// ─────────────────────────────────────────────────────────────
// Декораторы HTTP-методов: @Get, @Post, @Put, @Delete, @Patch.
//
// Сохраняют метаданные о маршрутах в конструкторе класса:
//   Reflect.defineMetadata('controller:routes', [...], target.constructor)
//
// Application читает эти метаданные при bootstrap и регистрирует
// маршруты в Router.
// ─────────────────────────────────────────────────────────────

export interface RouteMetadata {
  method: string;
  path: string;
  handlerName: string | symbol;
}

function createMethodDecorator(method: string) {
  return (path: string): MethodDecorator => {
    return (
      target: Object,
      propertyKey: string | symbol,
      _descriptor: TypedPropertyDescriptor<any>,
    ): void => {
      const constructor = target.constructor;
      const routes: RouteMetadata[] =
        Reflect.getMetadata('controller:routes', constructor) ?? [];

      routes.push({ method, path, handlerName: propertyKey });

      Reflect.defineMetadata('controller:routes', routes, constructor);
    };
  };
}

export const Get = createMethodDecorator('GET');
export const Post = createMethodDecorator('POST');
export const Put = createMethodDecorator('PUT');
export const Delete = createMethodDecorator('DELETE');
export const Patch = createMethodDecorator('PATCH');
