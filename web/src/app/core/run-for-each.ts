import { Observable, catchError, forkJoin, map, of } from 'rxjs';

export function runForEach<T>(items: T[], action: (item: T) => Observable<unknown>): Observable<number> {
  if (items.length === 0) return of(0);
  return forkJoin(
    items.map((item) =>
      action(item).pipe(
        map(() => true),
        catchError(() => of(false)),
      ),
    ),
  ).pipe(map((results) => results.filter((succeeded) => !succeeded).length));
}
