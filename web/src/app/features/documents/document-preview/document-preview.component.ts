import { Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { map, Observable } from 'rxjs';
import { DocumentsApiService } from '../../../core/api/documents-api.service';
import { DocumentItem, DocumentPage } from '../../../core/api/models/document.model';
import { I18N_FR } from '../../../shared/i18n/fr';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { LoadStateComponent } from '../../../shared/ui/load-state/load-state.component';

interface Preview {
  fileUrl?: string;
  pages?: DocumentPage[];
}

const TEXT_ONLY = ['docx', 'pptx'];

@Component({
  selector: 'app-document-preview',
  standalone: true,
  imports: [EmptyStateComponent, LoadStateComponent],
  templateUrl: './document-preview.component.html',
  styleUrl: './document-preview.component.css',
})
export class DocumentPreviewComponent {
  readonly document = input.required<DocumentItem>();
  private readonly api = inject(DocumentsApiService);
  private readonly sanitizer = inject(DomSanitizer);
  readonly i18n = I18N_FR.documentsPage.detail.preview;
  readonly preview = rxResource({
    params: () => ({ id: this.document().id, version: this.document().version }),
    stream: ({ params }) => this.load(params.id),
  });
  readonly isImage = computed(() => this.document().fileType === 'image');
  readonly fileUrl = computed(() => (this.preview.hasValue() ? this.preview.value().fileUrl : undefined));
  readonly frameUrl = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(this.fileUrl() ?? 'about:blank'));
  readonly pages = computed(() => (this.preview.hasValue() ? (this.preview.value().pages ?? []) : []));

  constructor() {
    effect((onCleanup) => {
      const url = this.fileUrl();
      if (url) onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  private load(id: string): Observable<Preview> {
    return TEXT_ONLY.includes(this.document().fileType)
      ? this.api.getPages(id).pipe(map((pages) => ({ pages })))
      : this.api.downloadDocument(id).pipe(map((blob) => ({ fileUrl: URL.createObjectURL(blob) })));
  }
}
