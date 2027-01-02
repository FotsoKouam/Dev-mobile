import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, OnInit, TemplateRef, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ActivityApiService } from '../../core/api/activity-api.service';
import { DocumentsApiService } from '../../core/api/documents-api.service';
import { ActivitySummary, ConversationActivity, ProcessingDocument } from '../../core/api/models/activity.model';
import { DocumentStatus } from '../../core/api/models/document.model';
import { PageMeta } from '../../core/api/models/school.model';
import { SessionService } from '../../core/session.service';
import { I18N_FR } from '../../shared/i18n/fr';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { ColumnDef, DataTableComponent } from '../../shared/ui/data-table/data-table.component';
import { DailyChartComponent } from '../../shared/ui/daily-chart/daily-chart.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { ErrorBannerComponent } from '../../shared/ui/error-banner/error-banner.component';
import { StatCardComponent } from '../../shared/ui/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge/status-badge.component';
import { ToastService } from '../../shared/ui/toast/toast.service';

type ActivityTab = 'conversations' | 'processing';

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    AdminLayoutComponent,
    DataTableComponent,
    DailyChartComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    StatCardComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './activity.component.html',
  styleUrl: './activity.component.css',
})
export class ActivityComponent implements OnInit, AfterViewInit {
  private readonly api = inject(ActivityApiService);
  private readonly documentsApi = inject(DocumentsApiService);
  private readonly session = inject(SessionService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  readonly i18n = I18N_FR.activityPage;
  readonly common = I18N_FR.common;
  readonly periods = [7, 14, 30];
  readonly statuses: DocumentStatus[] = ['pending', 'ocr', 'segmentation', 'indexing', 'error'];

  @ViewChild('userTpl') userTpl!: TemplateRef<unknown>;
  @ViewChild('dateTpl') dateTpl!: TemplateRef<unknown>;
  @ViewChild('documentTpl') documentTpl!: TemplateRef<unknown>;
  @ViewChild('statusTpl') statusTpl!: TemplateRef<unknown>;
  @ViewChild('actionsTpl') actionsTpl!: TemplateRef<unknown>;
  conversationColumns: ColumnDef<ConversationActivity>[] = [];
  processingColumns: ColumnDef<ProcessingDocument>[] = [];

  readonly tab = signal<ActivityTab>('conversations');
  readonly days = signal(14);
  readonly summary = signal<ActivitySummary | null>(null);
  readonly conversations = signal<ConversationActivity[]>([]);
  readonly processing = signal<ProcessingDocument[]>([]);
  readonly meta = signal<PageMeta | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly search = signal('');
  readonly status = signal<DocumentStatus | ''>('');
  readonly page = signal(1);

  get canReprocess(): boolean {
    return this.session.hasPermission('replace_or_delete_document');
  }

  ngOnInit(): void {
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.search.set(term);
        this.loadTable(1);
      });
    this.reload();
  }

  ngAfterViewInit(): void {
    this.conversationColumns = [
      { key: 'user', header: this.i18n.table.user, template: this.userTpl },
      { key: 'questions', header: this.i18n.table.questions, align: 'center' },
      { key: 'unanswered', header: this.i18n.table.unanswered, align: 'center' },
      { key: 'updatedAt', header: this.i18n.table.lastActivity, template: this.dateTpl },
    ];
    this.processingColumns = [
      { key: 'name', header: this.i18n.table.document, template: this.documentTpl },
      { key: 'spaceName', header: this.i18n.table.space },
      { key: 'status', header: this.i18n.table.step, template: this.statusTpl },
      { key: 'updatedAt', header: this.i18n.table.updatedAt, template: this.dateTpl },
      { key: 'actions', header: '', template: this.actionsTpl, align: 'right' },
    ];
  }

  reload(): void {
    this.loadSummary();
    this.loadTable();
  }

  selectTab(tab: ActivityTab): void {
    this.tab.set(tab);
    this.search.set('');
    this.status.set('');
    this.loadTable(1);
  }

  onDaysChange(days: number): void {
    this.days.set(Number(days));
    this.loadSummary();
  }

  onSearch(value: string): void {
    this.search$.next(value.trim());
  }

  onStatusChange(status: DocumentStatus | ''): void {
    this.status.set(status);
    this.loadTable(1);
  }

  loadSummary(): void {
    this.api.getSummary(this.days()).subscribe({
      next: (summary) => this.summary.set(summary),
      error: () => this.error.set(true),
    });
  }

  loadTable(page = this.page()): void {
    const tab = this.tab();
    this.page.set(page);
    this.meta.set(undefined);
    this.loading.set(true);
    this.error.set(false);
    const failed = () => {
      this.loading.set(false);
      this.error.set(true);
    };
    if (tab === 'conversations') {
      this.api.getConversations({ page, limit: 10, search: this.search() || undefined }).subscribe({
        next: (result) => {
          if (this.tab() !== tab) return;
          this.conversations.set(result.data);
          this.meta.set(result.meta);
          this.loading.set(false);
        },
        error: failed,
      });
      return;
    }
    this.api.getProcessing({ page, limit: 10, status: this.status() || undefined }).subscribe({
      next: (result) => {
        if (this.tab() !== tab) return;
        this.processing.set(result.data);
        this.meta.set(result.meta);
        this.loading.set(false);
      },
      error: failed,
    });
  }

  reprocess(document: ProcessingDocument): void {
    this.documentsApi.reprocessDocument(document.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.toastReprocess);
        this.reload();
      },
      error: () => this.toast.error(this.i18n.reprocessError),
    });
  }
}
