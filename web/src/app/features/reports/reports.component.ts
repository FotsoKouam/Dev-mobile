import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AnswerReportItem, AnswerReportsApiService } from '../../core/api/answer-reports-api.service';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { I18N_FR } from '../../shared/i18n/fr';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [DatePipe, AdminLayoutComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css',
})
export class ReportsComponent implements OnInit {
  private readonly api = inject(AnswerReportsApiService);

  readonly i18n = I18N_FR.reportsPage;
  readonly reasons = ['wrong', 'outdated', 'unsupported', 'other'] as const;
  readonly limit = 10;

  readonly reports = signal<AnswerReportItem[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly reason = signal('');
  readonly loading = signal(false);
  readonly failed = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.getReports(this.page(), this.limit, this.reason()).subscribe({
      next: (result) => {
        this.reports.set(result.data);
        this.total.set(result.meta.total);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  onReasonChange(reason: string): void {
    this.reason.set(reason);
    this.page.set(1);
    this.load();
  }

  goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  get lastPage(): number {
    return Math.max(1, Math.ceil(this.total() / this.limit));
  }
}
