import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnChanges,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import { DocumentsApiService } from '../../../core/api/documents-api.service';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { Space } from '../../../core/api/models/space.model';
import { DocumentItem } from '../../../core/api/models/document.model';
import { I18N_FR } from '../../../shared/i18n/fr';

const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.heic'];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 Mo

@Component({
  selector: 'app-document-upload',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './document-upload.component.html',
  styleUrl: './document-upload.component.css',
})
export class DocumentUploadComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() initialSpaceId?: string;
  @Input() preloadedSpaces: Space[] = [];

  @Output() modalClosed = new EventEmitter<void>();
  @Output() documentUploaded = new EventEmitter<DocumentItem>();

  private readonly documentsApi = inject(DocumentsApiService);
  private readonly spacesApi = inject(SpacesApiService);
  private readonly toast = inject(ToastService);

  readonly i18n = I18N_FR;

  readonly availableSpaces = signal<Space[]>([]);
  readonly loadingSpaces = signal<boolean>(false);
  readonly selectedSpaceId = signal<string>('');
  readonly selectedFile = signal<File | null>(null);
  readonly customName = signal<string>('');
  readonly isUploading = signal<boolean>(false);

  readonly spaceError = signal<string>('');
  readonly fileError = signal<string>('');
  readonly serverError = signal<string>('');

  ngOnInit(): void {
    if (this.isOpen) {
      this.resetForm();
      this.loadSpaces();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.resetForm();
      this.loadSpaces();
    }
  }

  resetForm(): void {
    this.spaceError.set('');
    this.fileError.set('');
    this.serverError.set('');
    this.selectedFile.set(null);
    this.customName.set('');
    this.isUploading.set(false);

    if (this.initialSpaceId) {
      this.selectedSpaceId.set(this.initialSpaceId);
    } else {
      this.selectedSpaceId.set('');
    }
  }

  loadSpaces(): void {
    if (this.preloadedSpaces && this.preloadedSpaces.length > 0) {
      this.availableSpaces.set(this.preloadedSpaces);
      return;
    }

    this.loadingSpaces.set(true);
    this.spacesApi.getSpaces({ limit: 100, status: 'active' }).subscribe({
      next: (page) => {
        this.availableSpaces.set(page?.data || []);
        this.loadingSpaces.set(false);
      },
      error: () => {
        this.availableSpaces.set([]);
        this.loadingSpaces.set(false);
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) {
      this.selectedFile.set(null);
      return;
    }

    const file = input.files[0];
    this.fileError.set('');
    this.serverError.set('');

    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      this.fileError.set(this.i18n.documentsPage.uploadModal.errors.invalidExtension);
      this.selectedFile.set(null);
      input.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.fileError.set(this.i18n.documentsPage.uploadModal.errors.maxSizeExceeded);
      this.selectedFile.set(null);
      input.value = '';
      return;
    }

    this.selectedFile.set(file);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  validate(): boolean {
    let valid = true;
    this.spaceError.set('');
    this.fileError.set('');
    this.serverError.set('');

    if (!this.selectedSpaceId()) {
      this.spaceError.set(this.i18n.documentsPage.uploadModal.errors.spaceRequired);
      valid = false;
    }

    const file = this.selectedFile();
    if (!file) {
      this.fileError.set(this.i18n.documentsPage.uploadModal.errors.fileRequired);
      valid = false;
    }

    return valid;
  }

  onSubmit(): void {
    if (!this.validate()) return;

    const file = this.selectedFile()!;
    const spaceId = this.selectedSpaceId();
    const name = this.customName();

    this.isUploading.set(true);
    this.serverError.set('');

    this.documentsApi.uploadDocument(spaceId, file, name).subscribe({
      next: (uploadedDoc) => {
        this.isUploading.set(false);
        this.toast.success(this.i18n.documentsPage.uploadModal.toastSuccess);
        this.documentUploaded.emit(uploadedDoc);
        this.onCancel();
      },
      error: (err) => {
        this.isUploading.set(false);
        const status = err?.status;
        const msg = err?.error?.message;

        if (status === 400) {
          this.serverError.set(msg || this.i18n.documentsPage.uploadModal.errors.typeNotAllowed);
        } else if (status === 403) {
          this.serverError.set(this.i18n.documentsPage.uploadModal.errors.forbidden);
        } else if (status === 409) {
          this.serverError.set(this.i18n.documentsPage.uploadModal.errors.conflictSpace);
        } else if (status === 413) {
          this.serverError.set(msg || this.i18n.documentsPage.uploadModal.errors.payloadTooLarge);
        } else {
          this.serverError.set(msg || this.i18n.common.errorNetwork);
        }
      },
    });
  }

  onCancel(): void {
    this.modalClosed.emit();
  }
}
