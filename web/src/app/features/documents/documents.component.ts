import {
  Component,
  OnInit,
  AfterViewInit,
  TemplateRef,
  ViewChild,
  inject,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { DocumentsApiService } from '../../core/api/documents-api.service';
import { SpacesApiService } from '../../core/api/spaces-api.service';
import { SessionService } from '../../core/session.service';
import { School, Program } from '../../core/api/models/school.model';
import { Space } from '../../core/api/models/space.model';
import {
  DocumentItem,
  DocumentStats,
  DocumentFileType,
  DocumentStatus,
} from '../../core/api/models/document.model';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { StatCardComponent } from '../../shared/ui/stat-card/stat-card.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge/status-badge.component';
import { DataTableComponent, ColumnDef } from '../../shared/ui/data-table/data-table.component';
import { SpaceFormComponent } from '../../shared/ui/space-form/space-form.component';
import { DocumentUploadComponent } from './document-upload/document-upload.component';
import { DocumentVersionUploadComponent } from './document-version-upload/document-version-upload.component';
import { DocumentDetailComponent } from './document-detail/document-detail.component';
import { runForEach } from '../../core/run-for-each';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog/confirm-dialog.component';
import { SelectionBarComponent } from '../../shared/ui/selection-bar/selection-bar.component';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { I18N_FR } from '../../shared/i18n/fr';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminLayoutComponent,
    StatCardComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    DataTableComponent,
    SpaceFormComponent,
    DocumentUploadComponent,
    DocumentVersionUploadComponent,
    DocumentDetailComponent,
    ConfirmDialogComponent,
    SelectionBarComponent,
  ],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.css',
})
export class DocumentsComponent implements OnInit, AfterViewInit {
  private readonly documentsApi = inject(DocumentsApiService);
  private readonly spacesApi = inject(SpacesApiService);
  private readonly sessionService = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly i18n = I18N_FR;

  @ViewChild('docNameTpl') docNameTpl!: TemplateRef<any>;
  @ViewChild('docTypeTpl') docTypeTpl!: TemplateRef<any>;
  @ViewChild('docSpaceTpl') docSpaceTpl!: TemplateRef<any>;
  @ViewChild('docVersionTpl') docVersionTpl!: TemplateRef<any>;
  @ViewChild('docStatusTpl') docStatusTpl!: TemplateRef<any>;
  @ViewChild('docAddedByTpl') docAddedByTpl!: TemplateRef<any>;
  @ViewChild('docDateTpl') docDateTpl!: TemplateRef<any>;
  @ViewChild('docActionsTpl') docActionsTpl!: TemplateRef<any>;

  columns: ColumnDef<DocumentItem>[] = [];

  // Filtres
  readonly selectedSchoolId = signal<string>('');
  readonly selectedProgramId = signal<string>('');
  readonly selectedSpaceId = signal<string>('');
  readonly selectedFileType = signal<string>('');
  readonly selectedStatus = signal<string>('');
  readonly searchQuery = signal<string>('');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);
  readonly totalItems = signal<number>(0);

  get paginationMeta(): { page: number; limit: number; total: number } {
    return {
      page: this.currentPage(),
      limit: this.pageSize(),
      total: this.totalItems(),
    };
  }

  // Recherche avec debounce
  private readonly searchSubject = new Subject<string>();
  private lastFilterState: string | null = null;

  // Données réelles
  readonly schools = signal<School[]>([]);
  readonly programs = signal<Program[]>([]);
  readonly spaces = signal<Space[]>([]);
  readonly documents = signal<DocumentItem[]>([]);
  readonly stats = signal<DocumentStats | null>(null);

  // États de chargement
  readonly loadingSchools = signal<boolean>(false);
  readonly loadingPrograms = signal<boolean>(false);
  readonly loadingSpaces = signal<boolean>(false);
  readonly loadingDocuments = signal<boolean>(false);
  readonly loadingStats = signal<boolean>(false);
  readonly errorStats = signal<boolean>(false);

  // Modals & Panneaux
  readonly isCreateSpaceModalOpen = signal<boolean>(false);
  readonly isUploadModalOpen = signal<boolean>(false);
  readonly isVersionUploadModalOpen = signal<boolean>(false);
  readonly isDetailPanelOpen = signal<boolean>(false);
  readonly selectedDocument = signal<DocumentItem | null>(null);
  readonly documentToReplace = signal<DocumentItem | null>(null);

  readonly selection = signal<DocumentItem[]>([]);
  readonly toDelete = signal<DocumentItem[]>([]);
  readonly applyingSelection = signal(false);
  readonly toReprocess = computed(() => this.selection().filter((document) => document.status === 'error'));
  readonly namesToDelete = computed(() => this.toDelete().map((document) => document.name));

  get canDeleteDocument(): boolean {
    return this.sessionService.hasPermission('replace_or_delete_document');
  }

  deleteDocuments(): void {
    const documents = this.toDelete();
    this.applyingSelection.set(true);
    runForEach(documents, (document) => this.documentsApi.deleteDocument(document.id)).subscribe((failures) => {
      this.toDelete.set([]);
      this.isDetailPanelOpen.set(false);
      this.finishSelection(failures, this.i18n.documentDelete.done(documents.length));
    });
  }

  reprocessDocuments(): void {
    this.applyingSelection.set(true);
    runForEach(this.toReprocess(), (document) => this.documentsApi.reprocessDocument(document.id)).subscribe(
      (failures) => this.finishSelection(failures, this.i18n.activityPage.toastReprocess),
    );
  }

  private finishSelection(failures: number, success: string): void {
    this.applyingSelection.set(false);
    if (failures > 0) this.toast.error(this.i18n.selection.failed(failures));
    else this.toast.success(success);
    this.currentPage.set(1);
    this.updateQueryParams();
    this.loadDocuments();
    this.loadStats();
  }

  get canAddDocument(): boolean {
    return this.sessionService.hasPermission('add_document');
  }

  get canManageSpaces(): boolean {
    return this.sessionService.hasPermission('manage_spaces');
  }

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((query) => {
        this.searchQuery.set(query);
        this.currentPage.set(1);
        this.updateQueryParams();
        this.loadDocuments();
      });

    this.route.queryParams.subscribe((params) => {
      const schoolId: string = params['schoolId'] || '';
      if (schoolId !== this.selectedSchoolId() || (schoolId && !this.spaces().length)) {
        this.loadPrograms(schoolId);
        this.loadSpaces(schoolId);
      }
      this.selectedSchoolId.set(schoolId);
      this.selectedProgramId.set(params['programId'] || '');
      this.selectedSpaceId.set(params['spaceId'] || '');
      this.selectedFileType.set(params['fileType'] || '');
      this.selectedStatus.set(params['status'] || '');
      this.searchQuery.set(params['search'] || '');
      this.currentPage.set(Math.max(1, parseInt(params['page'], 10) || 1));

      const filterState = this.filterState();
      if (filterState !== this.lastFilterState) {
        this.loadDocuments();
        this.loadStats();
      }
    });

    this.loadSchools();
  }

  get hasActiveFilters(): boolean {
    return [
      this.searchQuery(),
      this.selectedSchoolId(),
      this.selectedProgramId(),
      this.selectedSpaceId(),
      this.selectedFileType(),
      this.selectedStatus(),
    ].some((value) => !!value);
  }

  resetFilters(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  private filterState(): string {
    return JSON.stringify([
      this.searchQuery(),
      this.selectedSchoolId(),
      this.selectedProgramId(),
      this.selectedSpaceId(),
      this.selectedFileType(),
      this.selectedStatus(),
      this.currentPage(),
    ]);
  }

  ngAfterViewInit(): void {
    this.initColumns();
  }

  initColumns(): void {
    this.columns = [
      {
        key: 'name',
        header: this.i18n.documentsPage.table.documentName,
        template: this.docNameTpl,
      },
      {
        key: 'type',
        header: this.i18n.documentsPage.table.type,
        width: '90px',
        template: this.docTypeTpl,
      },
      {
        key: 'space',
        header: this.i18n.documentsPage.table.space,
        template: this.docSpaceTpl,
      },
      {
        key: 'version',
        header: this.i18n.documentsPage.table.version,
        width: '75px',
        template: this.docVersionTpl,
      },
      {
        key: 'status',
        header: this.i18n.documentsPage.table.status,
        width: '120px',
        template: this.docStatusTpl,
      },
      {
        key: 'addedBy',
        header: this.i18n.documentsPage.table.addedBy,
        template: this.docAddedByTpl,
      },
      {
        key: 'createdAt',
        header: this.i18n.documentsPage.table.addedAt,
        width: '110px',
        template: this.docDateTpl,
      },
      {
        key: 'actions',
        header: this.i18n.documentsPage.table.actions,
        width: '80px',
        align: 'right',
        template: this.docActionsTpl,
      },
    ];
  }

  loadStats(): void {
    this.loadingStats.set(true);
    this.errorStats.set(false);

    const sId = this.selectedSchoolId() || undefined;
    const pId = this.selectedProgramId() || undefined;

    this.documentsApi.getStats(sId, pId).subscribe({
      next: (res) => {
        this.stats.set(res);
        this.loadingStats.set(false);
      },
      error: () => {
        this.stats.set(null);
        this.loadingStats.set(false);
        this.errorStats.set(true);
      },
    });
  }

  loadDocuments(): void {
    this.selection.set([]);
    this.lastFilterState = this.filterState();
    this.loadingDocuments.set(true);

    this.documentsApi
      .getDocuments({
        page: this.currentPage(),
        limit: this.pageSize(),
        schoolId: this.selectedSchoolId() || undefined,
        programId: this.selectedProgramId() || undefined,
        spaceId: this.selectedSpaceId() || undefined,
        fileType: (this.selectedFileType() as DocumentFileType) || undefined,
        status: (this.selectedStatus() as DocumentStatus) || undefined,
        search: this.searchQuery() || undefined,
      })
      .subscribe({
        next: (page) => {
          this.documents.set(page?.data || []);
          this.totalItems.set(page?.meta?.total ?? page?.data?.length ?? 0);
          this.loadingDocuments.set(false);
        },
        error: () => {
          this.documents.set([]);
          this.totalItems.set(0);
          this.loadingDocuments.set(false);
        },
      });
  }

  loadSchools(): void {
    this.loadingSchools.set(true);
    this.spacesApi.getSchools(100).subscribe({
      next: (page) => {
        this.schools.set(page.data || []);
        this.loadingSchools.set(false);
      },
      error: () => {
        this.schools.set([]);
        this.loadingSchools.set(false);
      },
    });
  }

  loadPrograms(schoolId: string): void {
    if (!schoolId) {
      this.programs.set([]);
      return;
    }
    this.loadingPrograms.set(true);
    this.spacesApi.getSchoolPrograms(schoolId).subscribe({
      next: (res) => {
        this.programs.set(res?.data || []);
        this.loadingPrograms.set(false);
      },
      error: () => {
        this.programs.set([]);
        this.loadingPrograms.set(false);
      },
    });
  }

  loadSpaces(schoolId: string): void {
    if (!schoolId) {
      this.spaces.set([]);
      return;
    }
    this.loadingSpaces.set(true);
    this.spacesApi
      .getSpaces({
        schoolId,
        limit: 100,
      })
      .subscribe({
        next: (page) => {
          this.spaces.set(page.data || []);
          this.loadingSpaces.set(false);
        },
        error: () => {
          this.spaces.set([]);
          this.loadingSpaces.set(false);
        },
      });
  }

  getSpaceOptionLabel(space: Space): string {
    const scopeLabel = space.scope === 'school'
      ? 'école'
      : space.scope === 'program'
      ? 'filière'
      : space.scope === 'role'
      ? 'rôle'
      : 'individuel';
    return `${space.name} (${scopeLabel})`;
  }

  onSearchInput(value: string): void {
    this.searchSubject.next(value);
  }

  onSchoolFilterChange(schoolId: string): void {
    this.selectedSchoolId.set(schoolId);
    this.selectedProgramId.set('');
    this.selectedSpaceId.set('');
    this.currentPage.set(1);
    this.loadPrograms(schoolId);
    this.loadSpaces(schoolId);
    this.updateQueryParams();
    this.loadDocuments();
    this.loadStats();
  }

  onProgramFilterChange(programId: string): void {
    this.selectedProgramId.set(programId);
    // Si la filière change, le filtre Espace ne se réinitialise pas, sauf si l'espace sélectionné n'appartient plus à la nouvelle sélection
    if (this.selectedSpaceId()) {
      const currentSpace = this.spaces().find((s) => s.id === this.selectedSpaceId());
      if (currentSpace && currentSpace.scope === 'program' && currentSpace.scopeProgramId && currentSpace.scopeProgramId !== programId) {
        this.selectedSpaceId.set('');
      }
    }
    this.currentPage.set(1);
    this.updateQueryParams();
    this.loadDocuments();
    this.loadStats();
  }

  onSpaceFilterChange(spaceId: string): void {
    this.selectedSpaceId.set(spaceId);
    this.currentPage.set(1);
    this.updateQueryParams();
    this.loadDocuments();
  }

  onFileTypeFilterChange(type: string): void {
    this.selectedFileType.set(type);
    this.currentPage.set(1);
    this.updateQueryParams();
    this.loadDocuments();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
    this.updateQueryParams();
    this.loadDocuments();
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.updateQueryParams();
    this.loadDocuments();
  }

  updateQueryParams(): void {
    const q: Record<string, string | number | undefined> = {};
    if (this.selectedSchoolId()) q['schoolId'] = this.selectedSchoolId();
    if (this.selectedProgramId()) q['programId'] = this.selectedProgramId();
    if (this.selectedSpaceId()) q['spaceId'] = this.selectedSpaceId();
    if (this.selectedFileType()) q['fileType'] = this.selectedFileType();
    if (this.selectedStatus()) q['status'] = this.selectedStatus();
    if (this.searchQuery()) q['search'] = this.searchQuery();
    if (this.currentPage() > 1) q['page'] = this.currentPage();

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: q,
    });
  }

  openCreateSpaceModal(): void {
    this.isCreateSpaceModalOpen.set(true);
  }

  onSpaceCreated(space: Space): void {
    if (this.selectedSchoolId() === space.school?.id) {
      this.loadSpaces(this.selectedSchoolId());
    }
  }

  openUploadModal(): void {
    this.isUploadModalOpen.set(true);
  }

  onDocumentUploaded(_newDoc: DocumentItem): void {
    this.loadDocuments();
    this.loadStats();
  }

  openReplaceVersionModal(doc: DocumentItem): void {
    this.documentToReplace.set(doc);
    this.isVersionUploadModalOpen.set(true);
  }

  onVersionUploaded(updatedDoc: DocumentItem): void {
    this.isVersionUploadModalOpen.set(false);
    this.selectedDocument.set(updatedDoc);
    this.loadDocuments();
    this.loadStats();
  }

  onDocumentRefreshed(refreshedDoc: DocumentItem): void {
    this.selectedDocument.set(refreshedDoc);
  }

  openDocumentDetail(doc: DocumentItem): void {
    this.documentsApi.getDocument(doc.id).subscribe({
      next: (freshDoc) => {
        this.selectedDocument.set(freshDoc);
        this.isDetailPanelOpen.set(true);
      },
      error: () => {
        this.selectedDocument.set(doc);
        this.isDetailPanelOpen.set(true);
      },
    });
  }

  fileTypeLabel(type: DocumentFileType): string {
    return this.i18n.documentsPage.fileTypes[type];
  }

  documentScope(document: DocumentItem): string {
    return [document.school?.name, document.program?.name].filter(Boolean).join(' · ');
  }

  formatDate(dateString: string): string {
    if (!dateString) return '—';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  }
}
