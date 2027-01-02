import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import { Program, CreateProgramDto, UpdateProgramDto } from '../../../core/api/models/school.model';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-program-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './program-form.component.html',
  styleUrl: './program-form.component.css',
})
export class ProgramFormComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() programToEdit?: Program | null;
  @Input() loading = false;

  @Output() formSubmit = new EventEmitter<CreateProgramDto | UpdateProgramDto>();
  @Output() formCancel = new EventEmitter<void>();

  readonly i18n = I18N_FR;

  formData = {
    name: '',
    description: '',
  };

  errors: {
    name?: string;
  } = {};

  serverError: string | null = null;

  get isEdit(): boolean {
    return !!this.programToEdit;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['programToEdit'] || changes['isOpen']) {
      if (this.isOpen) {
        this.reset();
      }
    }
  }

  reset(): void {
    this.errors = {};
    this.serverError = null;
    if (this.programToEdit) {
      this.formData = {
        name: this.programToEdit.name,
        description: this.programToEdit.description || '',
      };
    } else {
      this.formData = {
        name: '',
        description: '',
      };
    }
  }

  validate(): boolean {
    this.errors = {};
    this.serverError = null;

    const name = this.formData.name.trim();
    if (!name || name.length < 1 || name.length > 150) {
      this.errors.name = this.i18n.schools.programForm.errors.nameRequired;
      return false;
    }
    return true;
  }

  onSubmit(): void {
    if (!this.validate() || this.loading) {
      return;
    }

    const payload: CreateProgramDto | UpdateProgramDto = {
      name: this.formData.name.trim(),
      description: this.formData.description.trim() || null,
    };

    this.formSubmit.emit(payload);
  }

  handleApiError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 409) {
        this.errors.name = this.i18n.schools.programForm.errors.conflictName;
      } else if (error.status === 400) {
        const msg = Array.isArray(error.error?.message)
          ? error.error.message.join(', ')
          : error.error?.message || 'Données invalides.';
        this.serverError = msg;
      } else {
        this.serverError = 'Une erreur est survenue lors de l’enregistrement.';
      }
    } else {
      this.serverError = 'Une erreur est survenue lors de l’enregistrement.';
    }
  }

  close(): void {
    this.formCancel.emit();
  }
}

