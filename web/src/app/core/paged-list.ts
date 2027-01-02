import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

interface PageOf<T> {
  data: T[];
  meta: { total: number };
}

export class PagedList<T> {
  readonly items = signal<T[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private page = 0;
  private request?: Subscription;

  constructor(private readonly fetch: (page: number) => Observable<PageOf<T>>) {}

  reload(): void {
    this.page = 0;
    this.items.set([]);
    this.total.set(0);
    this.loadMore();
  }

  loadMore(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.fetch(this.page + 1).subscribe({
      next: ({ data, meta }) => {
        this.page += 1;
        this.items.update((items) => [...items, ...data]);
        this.total.set(meta.total);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
