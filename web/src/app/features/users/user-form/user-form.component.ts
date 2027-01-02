import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import {
  User,
  CreateUserDto,
  UpdateUserDto,
  UserRole,
  AuthMethod,
} from '../../../core/api/models/user.model';
import { School, Program } from '../../../core/api/models/school.model';
import { SchoolsApiService } from '../../../core/api/schools-api.service';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './user-form.component.html',
  styleUrl: './user-form.component.css',
})
export class UserFormComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() userToEdit?: User | null;
  @Input() loading = false;
  @Input() schools: School[] = [];

  @Output() formSubmit = new EventEmitter<CreateUserDto | UpdateUserDto>();
  @Output() formCancel = new EventEmitter<void>();

  private readonly schoolsApi = inject(SchoolsApiService);
  readonly i18n = I18N_FR;

  programs: Program[] = [];
  loadingPrograms = false;

  formData = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    schoolId: '',
    programId: '',
    roleCode: '' as UserRole | '',
  };

  errors: {
    firstName?: string;
    lastName?: string;
    email?: string;
    schoolId?: string;
    programId?: string;
    roleCode?: string;
  } = {};

  serverError: string | null = null;

  get isEdit(): boolean {
    return !!this.userToEdit;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userToEdit'] || changes['isOpen']) {
      if (this.isOpen) {
        this.reset();
      }
    }
  }

  reset(): void {
    this.errors = {};
    this.serverError = null;

    if (this.userToEdit) {
      this.formData = {
        firstName: this.userToEdit.firstName || '',
        lastName: this.userToEdit.lastName || '',
        email: this.userToEdit.email || '',
        phone: this.userToEdit.phone || '',
        schoolId: '',
        programId: '',
        roleCode: '',
      };
      this.programs = [];
    } else {
      this.formData = {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        schoolId: '',
        programId: '',
        roleCode: '',
      };
      this.programs = [];
    }
  }

  onSchoolChange(schoolId: string): void {
    this.formData.programId = '';
    this.programs = [];
    if (!schoolId) return;

    this.loadingPrograms = true;
    this.schoolsApi.getPrograms(schoolId, { limit: 100 }).subscribe({
      next: (res) => {
        this.programs = res.data || [];
        this.loadingPrograms = false;
      },
      error: () => {
        this.programs = [];
        this.loadingPrograms = false;
      },
    });
  }

  validate(): boolean {
    this.errors = {};
    this.serverError = null;
    let valid = true;

    const firstName = this.formData.firstName.trim();
    if (!firstName || firstName.length < 2 || firstName.length > 80) {
      this.errors.firstName = this.i18n.users.form.errors.firstNameRequired;
      valid = false;
    }

    const lastName = this.formData.lastName.trim();
    if (!lastName || lastName.length < 2 || lastName.length > 80) {
      this.errors.lastName = this.i18n.users.form.errors.lastNameRequired;
      valid = false;
    }

    const email = this.formData.email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      this.errors.email = this.i18n.users.form.errors.emailRequired;
      valid = false;
    } else if (!emailRegex.test(email)) {
      this.errors.email = this.i18n.users.form.errors.emailInvalid;
      valid = false;
    }

    if (!this.isEdit) {
      if (!this.formData.roleCode) {
        this.errors.roleCode = this.i18n.users.form.errors.roleRequired;
        valid = false;
      }

      // Si le rôle n'est pas platform_admin, l'école est requise
      if (this.formData.roleCode && this.formData.roleCode !== 'platform_admin' && !this.formData.schoolId) {
        this.errors.schoolId = this.i18n.users.form.errors.schoolRequired;
        valid = false;
      }

      // Pour staff et student, la filière est recommandée/requise si l'école a des filières
      if (
        (this.formData.roleCode === 'staff' || this.formData.roleCode === 'student') &&
        this.formData.schoolId &&
        this.programs.length > 0 &&
        !this.formData.programId
      ) {
        this.errors.programId = this.i18n.users.form.errors.programRequired;
        valid = false;
      }
    }

    return valid;
  }

  onSubmit(): void {
    if (!this.validate() || this.loading) {
      return;
    }

    if (this.isEdit) {
      const payload: UpdateUserDto = {
        firstName: this.formData.firstName.trim(),
        lastName: this.formData.lastName.trim(),
        phone: this.formData.phone.trim() || undefined,
      };
      this.formSubmit.emit(payload);
    } else {
      const payload: CreateUserDto = {
        email: this.formData.email.trim().toLowerCase(),
        firstName: this.formData.firstName.trim(),
        lastName: this.formData.lastName.trim(),
        phone: this.formData.phone.trim() || undefined,
        authMethod: 'google',
        assignment: this.formData.roleCode
          ? {
              roleCode: this.formData.roleCode,
              schoolId: this.formData.schoolId || undefined,
              programId: this.formData.programId || undefined,
            }
          : undefined,
      };
      this.formSubmit.emit(payload);
    }
  }

  handleApiError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 409) {
        this.errors.email = this.i18n.users.form.errors.conflictEmail;
      } else if (error.status === 403) {
        this.serverError = this.i18n.users.form.errors.forbidden;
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

