import { HttpParams } from '@angular/common/http';

export function toHttpParams(query: object): HttpParams {
  return Object.entries(query).reduce(
    (params, [key, value]) =>
      value === undefined || value === null || value === '' ? params : params.set(key, String(value)),
    new HttpParams(),
  );
}
