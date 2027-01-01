import {
  Component,
  EventEmitter,
  Input,
  Output,
  signal,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidePanelComponent } from '../../../shared/ui/side-panel/side-panel.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { DocumentsApiService } from '../../../core/api/documents-api.service';
import { SessionService } from '../../../core/session.service';
import {
  DocumentItem,
  DocumentVersionItem,
} from '../../../core/api/models/document.model';
import { I18N_FR } from '../../../shared/i18n/fr';

export type DocumentDetailTab = 'preview' | 'info' | 'access' | 'versions';

@Component({
  selector: 'app-document-detail',
  standalone: true,
  imports: [
    CommonModule,
    SidePanelComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './document-detail.component.html',
  styleUrl: './document-detail.component.css',
})
export class DocumentDetailComponent {
  @Input() isOpen = false;
  @Input() document: DocumentItem | null = null;
  @Output() panelClosed = new EventEmitter<void>();
  @Output() replaceVersionRequested = new EventEmitter<DocumentItem>();
  @Output() documentRefreshed = new EventEmitter<DocumentItem>();
  @Output() documentDeleted = new EventEmitter<DocumentItem>();

  private readonly documentsApi = inject(DocumentsApiService);
  private readonly sessionService = inject(SessionService);

  readonly i18n = I18N_FR;
  readonly activeTab = signal<DocumentDetailTab>('info');

  readonly isDownloading = signal<boolean>(false);
  readonly actionError = signal<string | null>(null);

  readonly versions = signal<DocumentVersionItem[]>([]);
  readonly loadingVersions = signal<boolean>(false);
  readonly errorVersions = signal<boolean>(false);

  get canDownload(): boolean {
    return (
      this.sessionService.hasPermission('manage_programs') ||
      this.sessionService.hasPermission('manage_schools')
    );
  }

  get canAddDocument(): boolean {
    return this.sessionService.hasPermission('add_document');
  }

  readonly confirmingDelete = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);

  get canDelete(): boolean {
    return this.sessionService.hasPermission('replace_or_delete_document');
  }

  onConfirmDelete(): void {
    const doc = this.document;
    if (!doc) return;

    this.actionError.set(null);
    this.isDeleting.set(true);
    this.documentsApi.deleteDocument(doc.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.confirmingDelete.set(false);
        this.documentDeleted.emit(doc);
      },
      error: () => {
        this.isDeleting.set(false);
        this.actionError.set(this.i18n.documentsPage.detail.errors.deleteFailed);
      },
    });
  }

  onSelectTab(tab: DocumentDetailTab): void {
    this.activeTab.set(tab);
    if (tab === 'versions') {
      this.loadVersions();
    }
  }

  loadVersions(): void {
    if (!this.document) return;

    this.loadingVersions.set(true);
    this.errorVersions.set(false);

    this.documentsApi.getDocumentVersions(this.document.id).subscribe({
      next: (page) => {
        this.versions.set(page.data || []);
        this.loadingVersions.set(false);
      },
      error: () => {
        this.errorVersions.set(true);
        this.loadingVersions.set(false);
      },
    });
  }

  onDownloadCurrent(): void {
    const doc = this.document;
    if (!doc || doc.status !== 'available') return;

    this.actionError.set(null);
    this.isDownloading.set(true);

    this.documentsApi.downloadDocument(doc.id).subscribe({
      next: (blob) => {
        this.isDownloading.set(false);
        this.triggerDownloadBlob(blob, doc.name);
        this.refreshDocumentData();
      },
      error: (err) => {
        this.isDownloading.set(false);
        const status = err?.status;
        if (status === 409) {
          this.actionError.set(this.i18n.documentsPage.detail.errors.conflictError);
        } else if (status === 403) {
          this.actionError.set(this.i18n.documentsPage.detail.errors.forbidden);
        } else {
          this.actionError.set(this.i18n.documentsPage.detail.errors.downloadFailed);
        }
      },
    });
  }

  onDownloadVersion(versionItem: DocumentVersionItem): void {
    const doc = this.document;
    if (!doc || doc.status !== 'available') return;

    this.actionError.set(null);
    this.isDownloading.set(true);

    // Si versionItem possède un id, appeler downloadDocumentVersion, sinon downloadDocument
    const download$ = versionItem.id
      ? this.documentsApi.downloadDocumentVersion(doc.id, versionItem.id)
      : this.documentsApi.downloadDocument(doc.id);

    download$.subscribe({
      next: (blob) => {
        this.isDownloading.set(false);
        this.triggerDownloadBlob(blob, versionItem.originalFilename || doc.name);
      },
      error: (err) => {
        this.isDownloading.set(false);
        const status = err?.status;
        if (status === 409) {
          this.actionError.set(this.i18n.documentsPage.detail.errors.conflictError);
        } else if (status === 403) {
          this.actionError.set(this.i18n.documentsPage.detail.errors.forbidden);
        } else {
          this.actionError.set(this.i18n.documentsPage.detail.errors.downloadFailed);
        }
      },
    });
  }

  private triggerDownloadBlob(blob: Blob, filename: string): void {
    try {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'document';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      // Ignorer si environnement non DOM (tests)
    }
  }

  refreshDocumentData(): void {
    if (!this.document) return;
    this.documentsApi.getDocument(this.document.id).subscribe({
      next: (freshDoc) => {
        this.document = freshDoc;
        this.documentRefreshed.emit(freshDoc);
      },
      error: () => {},
    });
  }

  onOpenReplaceVersion(): void {
    if (this.document) {
      this.replaceVersionRequested.emit(this.document);
    }
  }

  formatSize(bytes: number): string {
    if (!bytes || bytes === 0) return '0 o';
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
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

  onClose(): void {
    this.confirmingDelete.set(false);
    this.actionError.set(null);
    this.panelClosed.emit();
  }
}
