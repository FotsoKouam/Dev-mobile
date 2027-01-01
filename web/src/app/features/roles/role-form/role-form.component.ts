import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { FormFieldComponent } from '../../../shared/ui/form-field/form-field.component';
import { Role, CreateRoleDto, UpdateRoleDto } from '../../../core/api/models/role.model';
import { I18N_FR } from '../../../shared/i18n/fr';

export interface PermissionCheckbox {
  code: string;
  label: string;
  checked: boolean;
}

@Component({
  selector: 'app-role-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './role-form.component.html',
  styleUrl: './role-form.component.css',
})
export class RoleFormComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() roleToEdit?: Role | null;
  @Input() set role(val: Role | null | undefined) {
    this.roleToEdit = val;
  }
  @Input() loading = false;

  @Output() formSubmit = new EventEmitter<CreateRoleDto | UpdateRoleDto>();
  @Output() formCancel = new EventEmitter<void>();

  readonly i18n = I18N_FR;

  readonly allPermissionDefinitions: { code: string; label: string }[] = [
    { code: 'manage_schools', label: I18N_FR.permissions.manage_schools },
    { code: 'manage_programs', label: I18N_FR.permissions.manage_programs },
    { code: 'manage_users', label: I18N_FR.permissions.manage_users },
    { code: 'manage_roles', label: I18N_FR.permissions.manage_roles },
    { code: 'manage_assignments', label: I18N_FR.permissions.manage_assignments },
    { code: 'create_institutional_space', label: I18N_FR.permissions.create_institutional_space },
    { code: 'add_document', label: I18N_FR.permissions.add_document },
    { code: 'replace_or_delete_document', label: I18N_FR.permissions.replace_or_delete_document },
    { code: 'view_audit_log', label: I18N_FR.permissions.view_audit_log },
    { code: 'access_all_schools', label: I18N_FR.permissions.access_all_schools },
  ];

  permissionsList: PermissionCheckbox[] = [];

  formData = {
    name: '',
    code: '',
    description: '',
    scope: 'Sa filière',
  };

  errors: {
    name?: string;
    code?: string;
  } = {};

  serverError: string | null = null;

  get isEdit(): boolean {
    return !!this.roleToEdit;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['roleToEdit'] || changes['isOpen']) {
      if (this.isOpen) {
        this.reset();
      }
    }
  }

  reset(): void {
    this.errors = {};
    this.serverError = null;

    if (this.roleToEdit) {
      this.formData = {
        name: this.roleToEdit.name || '',
        code: this.roleToEdit.code || '',
        description: this.roleToEdit.description || '',
        scope: this.roleToEdit.scope || 'Sa filière',
      };
      const activePerms = new Set(this.roleToEdit.permissions || []);
      this.permissionsList = this.allPermissionDefinitions.map((p) => ({
        ...p,
        checked: activePerms.has(p.code),
      }));
    } else {
      this.formData = {
        name: '',
        code: '',
        description: '',
        scope: 'Sa filière',
      };
      this.permissionsList = this.allPermissionDefinitions.map((p) => ({
        ...p,
        checked: false,
      }));
    }
  }

  onTogglePermission(code: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const target = this.permissionsList.find((p) => p.code === code);
    if (target) {
      target.checked = checked;
    }
  }

  validate(): boolean {
    this.errors = {};
    this.serverError = null;
    let valid = true;

    const name = this.formData.name.trim();
    if (!name || name.length < 2 || name.length > 80) {
      this.errors.name = this.i18n.rolesPage.form.errors.nameRequired;
      valid = false;
    }

    if (!this.isEdit) {
      const code = this.formData.code.trim();
      const snakeCaseRegex = /^[a-z][a-z0-9_]{2,49}$/;
      if (!code || code.length < 3 || code.length > 50) {
        this.errors.code = this.i18n.rolesPage.form.errors.codeRequired;
        valid = false;
      } else if (!snakeCaseRegex.test(code)) {
        this.errors.code = this.i18n.rolesPage.form.errors.codeInvalid;
        valid = false;
      }
    }

    return valid;
  }

  onSubmit(): void {
    if (!this.validate() || this.loading) {
      return;
    }

    const selectedPermissions = this.permissionsList
      .filter((p) => p.checked)
      .map((p) => p.code);

    if (this.isEdit) {
      const payload: UpdateRoleDto = {
        name: this.formData.name.trim(),
        description: this.formData.description.trim() || undefined,
        permissions: selectedPermissions,
        scope: this.formData.scope,
      };
      this.formSubmit.emit(payload);
    } else {
      const payload: CreateRoleDto = {
        name: this.formData.name.trim(),
        code: this.formData.code.trim(),
        description: this.formData.description.trim() || undefined,
        permissions: selectedPermissions,
        scope: this.formData.scope,
      };
      this.formSubmit.emit(payload);
    }
  }

  handleApiError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 409) {
        this.errors.code = this.i18n.rolesPage.form.errors.conflictCode;
      } else if (error.status === 403) {
        this.serverError = this.i18n.rolesPage.form.errors.forbidden;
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
