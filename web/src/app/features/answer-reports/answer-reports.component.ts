import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, OnInit, TemplateRef, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { AnswerReportsApiService } from '../../core/api/answer-reports-api.service';
import { AnswerReport, AnswerReportReason, AnswerReportStatus } from '../../core/api/models/answer-report.model';
import { PageMeta } from '../../core/api/models/school.model';
import { I18N_FR } from '../../shared/i18n/fr';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { ColumnDef, DataTableComponent } from '../../shared/ui/data-table/data-table.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { ErrorBannerComponent } from '../../shared/ui/error-banner/error-banner.component';
import { SidePanelComponent } from '../../shared/ui/side-panel/side-panel.component';
import { ToastService } from '../../shared/ui/toast/toast.service';

@Component({
  selector: 'app-answer-reports',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    AdminLayoutComponent,
    DataTableComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    SidePanelComponent,
  ],
  templateUrl: './answer-reports.component.html',
  styleUrl: './answer-reports.component.css',
})
export class AnswerReportsComponent implements OnInit, AfterViewInit {
  private readonly api = inject(AnswerReportsApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  readonly i18n = I18N_FR.answerReportsPage;
  readonly common = I18N_FR.common;
  readonly reasons = Object.keys(this.i18n.reasons) as AnswerReportReason[];

  @ViewChild('answerTpl') answerTpl!: TemplateRef<unknown>;
  @ViewChild('reasonTpl') reasonTpl!: TemplateRef<unknown>;
  @ViewChild('userTpl') userTpl!: TemplateRef<unknown>;
  @ViewChild('dateTpl') dateTpl!: TemplateRef<unknown>;
  @ViewChild('statusTpl') statusTpl!: TemplateRef<unknown>;
  @ViewChild('actionsTpl') actionsTpl!: TemplateRef<unknown>;
  columns: ColumnDef<AnswerReport>[] = [];

  readonly reports = signal<AnswerReport[]>([]);
  readonly meta = signal<PageMeta | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly search = signal('');
  readonly reason = signal<AnswerReportReason | ''>('');
  readonly status = signal<AnswerReportStatus | ''>('open');
  readonly page = signal(1);
  readonly selected = signal<AnswerReport | null>(null);

  ngOnInit(): void {
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.search.set(term);
        this.reload(1);
      });
    this.reload(1);
  }

  ngAfterViewInit(): void {
    this.columns = [
      { key: 'answer', header: this.i18n.table.answer, template: this.answerTpl },
      { key: 'reason', header: this.i18n.table.reason, template: this.reasonTpl },
      { key: 'user', header: this.i18n.table.user, template: this.userTpl },
      { key: 'createdAt', header: this.i18n.table.date, template: this.dateTpl },
      { key: 'status', header: this.i18n.table.status, template: this.statusTpl },
      { key: 'actions', header: '', template: this.actionsTpl, align: 'right' },
    ];
  }

  reasonLabel(report: AnswerReport): string {
    return this.i18n.reasons[report.reason];
  }

  statusLabel(report: AnswerReport): string {
    return this.i18n.statuses[report.status];
  }

  onSearch(value: string): void {
    this.search$.next(value.trim());
  }

  onReasonChange(reason: AnswerReportReason | ''): void {
    this.reason.set(reason);
    this.reload(1);
  }

  onStatusChange(status: AnswerReportStatus | ''): void {
    this.status.set(status);
    this.reload(1);
  }

  reload(page = this.page()): void {
    this.page.set(page);
    this.loading.set(true);
    this.error.set(false);
    this.api
      .getReports({
        page,
        limit: 10,
        search: this.search() || undefined,
        reason: this.reason() || undefined,
        status: this.status() || undefined,
      })
      .subscribe({
        next: (result) => {
          this.reports.set(result.data);
          this.meta.set(result.meta);
          this.loading.set(false);
        },
        error: () => {
          this.reports.set([]);
          this.loading.set(false);
          this.error.set(true);
        },
      });
  }

  toggleStatus(report: AnswerReport): void {
    const status: AnswerReportStatus = report.status === 'open' ? 'resolved' : 'open';
    this.api.updateStatus(report.id, status).subscribe({
      next: () => {
        this.toast.success(status === 'resolved' ? this.i18n.toastResolved : this.i18n.toastReopened);
        this.selected.set(null);
        this.reload(this.reports().length === 1 && this.page() > 1 ? this.page() - 1 : this.page());
      },
      error: () => this.toast.error(this.common.errorNetwork),
    });
  }
}
