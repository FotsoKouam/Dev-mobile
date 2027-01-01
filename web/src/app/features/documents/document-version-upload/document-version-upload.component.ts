import {
  Component,
  EventEmitter,
  Input,
  Output,
  signal,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import { DocumentsApiService } from '../../../core/api/documents-api.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { DocumentItem } from '../../../core/api/models/document.model';
import { I18N_FR } from '../../../shared/i18n/fr';

const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.heic'];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 Mo

@Component({
  selector: 'app-document-version-upload',
  standalone: true,
  imports: [CommonModule, ModalComponent, FormFieldComponent],
  templateUrl: './document-version-upload.component.html',
  styleUrl: './document-version-upload.component.css',
})
export class DocumentVersionUploadComponent {
  @Input() isOpen = false;
  @Input() document: DocumentItem | null = null;
  @Output() versionUploaded = new EventEmitter<DocumentItem>();
  @Output() cancel = new EventEmitter<void>();

  private readonly documentsApi = inject(DocumentsApiService);
  private readonly toastService = inject(ToastService);

  readonly i18n = I18N_FR;

  readonly selectedFile = signal<File | null>(null);
  readonly fileError = signal<string | null>(null);
  readonly serverError = signal<string | null>(null);
  readonly isSubmitting = signal<boolean>(false);
  readonly isDragging = signal<boolean>(false);

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  handleFile(file: File): void {
    this.fileError.set(null);
    this.serverError.set(null);

    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      this.fileError.set(this.i18n.documentsPage.versionUploadModal.errors.invalidExtension);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.fileError.set(this.i18n.documentsPage.versionUploadModal.errors.maxSizeExceeded);
      return;
    }

    this.selectedFile.set(file);
  }

  removeFile(): void {
    this.selectedFile.set(null);
    this.fileError.set(null);
  }

  formatSize(bytes: number): string {
    if (!bytes || bytes === 0) return '0 o';
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  onCancel(): void {
    this.resetForm();
    this.cancel.emit();
  }

  onSubmit(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    const file = this.selectedFile();
    const doc = this.document;

    if (!doc) return;

    if (!file) {
      this.fileError.set(this.i18n.documentsPage.versionUploadModal.errors.fileRequired);
      return;
    }

    this.isSubmitting.set(true);
    this.serverError.set(null);

    this.documentsApi.addDocumentVersion(doc.id, file).subscribe({
      next: (updatedDoc) => {
        this.isSubmitting.set(false);
        this.toastService.success(this.i18n.documentsPage.versionUploadModal.toastSuccess);
        this.resetForm();
        this.versionUploaded.emit(updatedDoc);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const status = err?.status;
        if (status === 413) {
          this.serverError.set(this.i18n.documentsPage.versionUploadModal.errors.payloadTooLarge);
        } else if (status === 409) {
          this.serverError.set(this.i18n.documentsPage.versionUploadModal.errors.conflictDocument);
        } else if (status === 403) {
          this.serverError.set(this.i18n.documentsPage.versionUploadModal.errors.forbidden);
        } else if (status === 400) {
          this.serverError.set(this.i18n.documentsPage.versionUploadModal.errors.typeNotAllowed);
        } else {
          this.serverError.set(err?.error?.message || 'Une erreur est survenue.');
        }
      },
    });
  }

  private resetForm(): void {
    this.selectedFile.set(null);
    this.fileError.set(null);
    this.serverError.set(null);
    this.isSubmitting.set(false);
  }
}
