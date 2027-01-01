import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import { School, CreateSchoolDto, UpdateSchoolDto, SchoolType } from '../../../core/api/models/school.model';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-school-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './school-form.component.html',
  styleUrl: './school-form.component.css',
})
export class SchoolFormComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() schoolToEdit?: School | null;
  @Input() loading = false;

  @Output() formSubmit = new EventEmitter<CreateSchoolDto | UpdateSchoolDto>();
  @Output() formCancel = new EventEmitter<void>();

  readonly i18n = I18N_FR;

  formData: {
    name: string;
    type: SchoolType;
    city: string;
    address: string;
    phone: string;
    description: string;
    googleWorkspaceDomain: string;
    mainLanguage: string;
  } = this.initialData();

  errors: {
    name?: string;
    type?: string;
    city?: string;
    domain?: string;
  } = {};

  serverError: string | null = null;

  get isEdit(): boolean {
    return !!this.schoolToEdit;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['schoolToEdit'] || changes['isOpen']) {
      if (this.isOpen) {
        this.reset();
      }
    }
  }

  private initialData() {
    return {
      name: '',
      type: 'public' as SchoolType,
      city: '',
      address: '',
      phone: '',
      description: '',
      googleWorkspaceDomain: '',
      mainLanguage: 'fr',
    };
  }

  reset(): void {
    this.errors = {};
    this.serverError = null;

    if (this.schoolToEdit) {
      this.formData = {
        name: this.schoolToEdit.name,
        type: this.schoolToEdit.type,
        city: this.schoolToEdit.city,
        address: this.schoolToEdit.address || '',
        phone: this.schoolToEdit.phone || '',
        description: this.schoolToEdit.description || '',
        googleWorkspaceDomain: this.schoolToEdit.googleWorkspaceDomain || '',
        mainLanguage: this.schoolToEdit.mainLanguage || 'fr',
      };
    } else {
      this.formData = this.initialData();
    }
  }

  validate(): boolean {
    this.errors = {};
    this.serverError = null;
    let valid = true;

    const name = this.formData.name.trim();
    if (!name || name.length < 2 || name.length > 150) {
      this.errors.name = this.i18n.schools.form.errors.nameRequired;
      valid = false;
    }

    if (!this.formData.city.trim()) {
      this.errors.city = this.i18n.schools.form.errors.cityRequired;
      valid = false;
    }

    const domain = this.formData.googleWorkspaceDomain.trim();
    if (domain) {
      // pas de majuscule, pas d'@, pas d'espace
      const domainRegex = /^[a-z0-9.-]+\.[a-z]{2,}$/;
      if (domain.includes('@') || domain.includes(' ') || /[A-Z]/.test(domain) || !domainRegex.test(domain)) {
        this.errors.domain = this.i18n.schools.form.errors.domainInvalid;
        valid = false;
      }
    }

    return valid;
  }

  onSubmit(): void {
    if (!this.validate() || this.loading) {
      return;
    }

    const payload: CreateSchoolDto | UpdateSchoolDto = {
      name: this.formData.name.trim(),
      type: this.formData.type,
      city: this.formData.city.trim(),
      address: this.formData.address.trim() || null,
      phone: this.formData.phone.trim() || null,
      description: this.formData.description.trim() || null,
      googleWorkspaceDomain: this.formData.googleWorkspaceDomain.trim() || null,
      mainLanguage: this.formData.mainLanguage || 'fr',
    };

    this.formSubmit.emit(payload);
  }

  handleApiError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 409) {
        this.errors.name = this.i18n.schools.form.errors.conflictName;
      } else if (error.status === 403) {
        this.serverError = this.i18n.schools.form.errors.forbidden;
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

