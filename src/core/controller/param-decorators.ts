// ─────────────────────────────────────────────────────────────
// Декораторы параметров: @Body(), @Param(), @Query(), @Headers().
//
// Сохраняют метаданные о том, какой параметр метода откуда
// извлекать данные при обработке HTTP-запроса.
//
// Metadata format (на конструкторе класса):
//   'controller:params' → Map<handlerName, ParamMetadata[]>
//
// Каждый ParamMetadata указывает: какой индекс параметра,
// откуда брать данные (body / param / query / headers),
// и опциональное имя поля.
// ─────────────────────────────────────────────────────────────

export type ParamSource = 'body' | 'param' | 'query' | 'headers';

export interface ParamMetadata {
  index: number;
  source: ParamSource;
  name?: string; // для @Param('id') или @Query('page')
}

function getOrCreateParamsMap(
  target: Object,
): Map<string | symbol, ParamMetadata[]> {
  const constructor = target.constructor;
  let map: Map<string | symbol, ParamMetadata[]> | undefined =
    Reflect.getMetadata('controller:params', constructor);

  if (!map) {
    map = new Map();
    Reflect.defineMetadata('controller:params', map, constructor);
  }

  return map;
}

function addParamMetadata(
  source: ParamSource,
  name?: string,
): ParameterDecorator {
  return (
    target: Object,
    propertyKey: string | symbol | undefined,
    parameterIndex: number,
  ): void => {
    if (!propertyKey) return;

    const map = getOrCreateParamsMap(target);
    const existing = map.get(propertyKey) ?? [];

    existing.push({ index: parameterIndex, source, name });
    map.set(propertyKey, existing);
  };
}

/** Извлечь тело запроса. */
export function Body(): ParameterDecorator {
  return addParamMetadata('body');
}

/** Извлечь path-параметр: @Param('id') → req.params.id */
export function Param(name?: string): ParameterDecorator {
  return addParamMetadata('param', name);
}

/** Извлечь query-параметр: @Query('page') → req.query.page */
export function Query(name?: string): ParameterDecorator {
  return addParamMetadata('query', name);
}

/** Извлечь заголовки запроса. */
export function Headers(): ParameterDecorator {
  return addParamMetadata('headers');
}
