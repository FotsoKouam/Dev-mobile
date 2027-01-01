import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  ConversationActivityApiService,
  ConversationActivityPage,
} from '../../core/api/conversation-activity-api.service';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { I18N_FR } from '../../shared/i18n/fr';

@Component({
  selector: 'app-conversations',
  standalone: true,
  imports: [DatePipe, AdminLayoutComponent],
  templateUrl: './conversations.component.html',
  styleUrl: './conversations.component.css',
})
export class ConversationsComponent implements OnInit {
  private readonly api = inject(ConversationActivityApiService);

  readonly i18n = I18N_FR.conversationsPage;
  readonly limit = 10;

  readonly result = signal<ConversationActivityPage | null>(null);
  readonly page = signal(1);
  readonly search = signal('');
  readonly loading = signal(false);
  readonly failed = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.getActivity(this.page(), this.limit, this.search()).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.load();
  }

  goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  get lastPage(): number {
    return Math.max(1, Math.ceil((this.result()?.meta.total ?? 0) / this.limit));
  }
}
