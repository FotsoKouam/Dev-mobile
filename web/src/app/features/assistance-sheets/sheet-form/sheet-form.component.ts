import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssistanceSheetsApiService } from '../../../core/api/assistance-sheets-api.service';
import { DocumentsApiService } from '../../../core/api/documents-api.service';
import { AssistanceSheet, AssistanceStep, SaveAssistanceSheetDto } from '../../../core/api/models/assistance-sheet.model';
import { DocumentItem } from '../../../core/api/models/document.model';
import { Space } from '../../../core/api/models/space.model';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { I18N_FR } from '../../../shared/i18n/fr';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,39}$/;
const MAX_STEPS = 30;

const emptyStep = (): AssistanceStep => ({
  title: '',
  instruction: '',
  warning: null,
  documentId: null,
  pageNumber: null,
  excerpt: null,
});

@Component({
  selector: 'app-sheet-form',
  standalone: true,
  imports: [FormsModule, FormFieldComponent, ModalComponent],
  templateUrl: './sheet-form.component.html',
  styleUrl: './sheet-form.component.css',
})
export class SheetFormComponent implements OnInit {
  private readonly api = inject(AssistanceSheetsApiService);
  private readonly spacesApi = inject(SpacesApiService);
  private readonly documentsApi = inject(DocumentsApiService);

  readonly sheet = input<AssistanceSheet | null>(null);
  readonly saved = output<AssistanceSheet>();
  readonly closed = output<void>();

  readonly i18n = I18N_FR.assistancePage.form;
  readonly common = I18N_FR.common;
  readonly maxSteps = MAX_STEPS;

  readonly spaces = signal<Space[]>([]);
  readonly documents = signal<DocumentItem[]>([]);
  readonly saving = signal(false);
  readonly errors = signal<{ name?: string; code?: string; space?: string; steps?: string; server?: string }>({});

  code = '';
  name = '';
  location = '';
  description = '';
  spaceId = '';
  steps: AssistanceStep[] = [emptyStep()];

  ngOnInit(): void {
    const sheet = this.sheet();
    if (sheet) {
      this.code = sheet.code;
      this.name = sheet.name;
      this.location = sheet.location ?? '';
      this.description = sheet.description ?? '';
      this.spaceId = sheet.space.id;
      this.steps = sheet.steps.map((s) => ({ ...s }));
      this.loadDocuments();
    }
    this.spacesApi.getSpaces({ limit: 100, status: 'active' }).subscribe({
      next: (page) => this.spaces.set(page.data),
      error: () => this.errors.set({ server: this.common.errorNetwork }),
    });
  }

  onSpaceChange(spaceId: string): void {
    this.spaceId = spaceId;
    this.steps = this.steps.map((s) => ({ ...s, documentId: null, pageNumber: null, excerpt: null }));
    this.loadDocuments();
  }

  private loadDocuments(): void {
    this.documents.set([]);
    if (!this.spaceId) return;
    this.documentsApi.getDocuments({ spaceId: this.spaceId, limit: 100 }).subscribe({
      next: (page) => this.documents.set(page.data),
    });
  }

  addStep(): void {
    if (this.steps.length < MAX_STEPS) this.steps = [...this.steps, emptyStep()];
  }

  removeStep(index: number): void {
    this.steps = this.steps.filter((_, i) => i !== index);
  }

  moveStep(index: number, offset: -1 | 1): void {
    const target = index + offset;
    if (target < 0 || target >= this.steps.length) return;
    const steps = [...this.steps];
    [steps[index], steps[target]] = [steps[target], steps[index]];
    this.steps = steps;
  }

  private validate(): boolean {
    this.code = this.code.trim().toUpperCase();
    const errors = {
      ...(!this.name.trim() && { name: this.i18n.errors.name }),
      ...(!this.sheet() && !CODE_PATTERN.test(this.code) && { code: this.i18n.errors.code }),
      ...(!this.spaceId && { space: this.i18n.errors.space }),
      ...(this.steps.some((s) => !s.title.trim() || !s.instruction.trim()) && { steps: this.i18n.errors.steps }),
    };
    this.errors.set(errors);
    return Object.keys(errors).length === 0;
  }

  submit(): void {
    if (this.saving() || !this.validate()) return;
    const sheet = this.sheet();
    const text = (v: string | null) => v?.trim() || null;
    const dto: SaveAssistanceSheetDto = {
      ...(!sheet && { code: this.code }),
      name: this.name.trim(),
      location: text(this.location),
      description: text(this.description),
      spaceId: this.spaceId,
      steps: this.steps.map((s) => ({
        title: s.title.trim(),
        instruction: s.instruction.trim(),
        warning: text(s.warning),
        documentId: s.documentId || null,
        pageNumber: s.documentId && s.pageNumber ? Number(s.pageNumber) : null,
        excerpt: s.documentId ? text(s.excerpt) : null,
      })),
    };
    this.saving.set(true);
    (sheet ? this.api.updateSheet(sheet.id, dto) : this.api.createSheet(dto)).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.saved.emit(res);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        this.errors.set(e.status === 409 ? { code: this.i18n.errors.codeUsed } : { server: this.i18n.errors.server });
      },
    });
  }
}
