import { AfterViewInit, Component, DestroyRef, OnInit, TemplateRef, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { AssistanceSheetsApiService } from '../../core/api/assistance-sheets-api.service';
import { AssistanceSheet, AssistanceSheetStatus } from '../../core/api/models/assistance-sheet.model';
import { PageMeta } from '../../core/api/models/school.model';
import { I18N_FR } from '../../shared/i18n/fr';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { ColumnDef, DataTableComponent } from '../../shared/ui/data-table/data-table.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { ErrorBannerComponent } from '../../shared/ui/error-banner/error-banner.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge/status-badge.component';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { SheetFormComponent } from './sheet-form/sheet-form.component';
import { SheetQrComponent } from './sheet-qr/sheet-qr.component';

@Component({
  selector: 'app-assistance-sheets',
  standalone: true,
  imports: [
    FormsModule,
    AdminLayoutComponent,
    DataTableComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    StatusBadgeComponent,
    SheetFormComponent,
    SheetQrComponent,
  ],
  templateUrl: './assistance-sheets.component.html',
  styleUrl: './assistance-sheets.component.css',
})
export class AssistanceSheetsComponent implements OnInit, AfterViewInit {
  private readonly api = inject(AssistanceSheetsApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  readonly i18n = I18N_FR.assistancePage;
  readonly common = I18N_FR.common;
  readonly limit = 10;

  @ViewChild('nameTpl') nameTpl!: TemplateRef<unknown>;
  @ViewChild('stepsTpl') stepsTpl!: TemplateRef<unknown>;
  @ViewChild('statusTpl') statusTpl!: TemplateRef<unknown>;
  @ViewChild('actionsTpl') actionsTpl!: TemplateRef<unknown>;
  columns: ColumnDef<AssistanceSheet>[] = [];

  readonly sheets = signal<AssistanceSheet[]>([]);
  readonly meta = signal<PageMeta | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly search = signal('');
  readonly status = signal<AssistanceSheetStatus | ''>('');
  readonly page = signal(1);

  readonly formOpen = signal(false);
  readonly editing = signal<AssistanceSheet | null>(null);
  readonly qrSheet = signal<AssistanceSheet | null>(null);

  ngOnInit(): void {
    this.search$.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe((term) => {
      this.search.set(term);
      this.reload(1);
    });
    this.reload(1);
  }

  ngAfterViewInit(): void {
    this.columns = [
      { key: 'name', header: this.i18n.table.object, template: this.nameTpl },
      { key: 'code', header: this.i18n.table.code, cell: (s) => s.code },
      { key: 'space', header: this.i18n.table.space, cell: (s) => s.space.name },
      { key: 'steps', header: this.i18n.table.steps, template: this.stepsTpl, align: 'center' },
      { key: 'status', header: this.i18n.table.status, template: this.statusTpl },
      { key: 'actions', header: '', template: this.actionsTpl, align: 'right' },
    ];
  }

  onSearch(value: string): void {
    this.search$.next(value.trim());
  }

  onStatusChange(status: AssistanceSheetStatus | ''): void {
    this.status.set(status);
    this.reload(1);
  }

  reload(page = this.page()): void {
    this.page.set(page);
    this.loading.set(true);
    this.error.set(false);
    this.api
      .getSheets({ page, limit: this.limit, search: this.search() || undefined, status: this.status() || undefined })
      .subscribe({
        next: (res) => {
          this.sheets.set(res.data);
          this.meta.set(res.meta);
          this.loading.set(false);
        },
        error: () => {
          this.sheets.set([]);
          this.loading.set(false);
          this.error.set(true);
        },
      });
  }

  openForm(sheet: AssistanceSheet | null): void {
    this.editing.set(sheet);
    this.formOpen.set(true);
  }

  onSaved(sheet: AssistanceSheet): void {
    const created = !this.editing();
    this.formOpen.set(false);
    this.toast.success(created ? this.i18n.toastCreated : this.i18n.toastUpdated);
    this.reload(created ? 1 : this.page());
    if (created) this.qrSheet.set(sheet);
  }

  toggleStatus(sheet: AssistanceSheet): void {
    const status: AssistanceSheetStatus = sheet.status === 'active' ? 'inactive' : 'active';
    this.api.updateStatus(sheet.id, status).subscribe({
      next: () => {
        this.toast.success(status === 'active' ? this.i18n.toastActivated : this.i18n.toastDeactivated);
        this.reload();
      },
      error: () => this.error.set(true),
    });
  }
}
