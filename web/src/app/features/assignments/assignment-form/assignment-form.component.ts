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
  Assignment,
  CreateAssignmentDto,
  UpdateAssignmentDto,
} from '../../../core/api/models/assignment.model';
import { School, Program } from '../../../core/api/models/school.model';
import { User, UserRole } from '../../../core/api/models/user.model';
import { AssignmentsApiService } from '../../../core/api/assignments-api.service';
import { I18N_FR } from '../../../shared/i18n/fr';

export type RoleCode = UserRole;

@Component({
  selector: 'app-assignment-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './assignment-form.component.html',
  styleUrl: './assignment-form.component.css',
})
export class AssignmentFormComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() assignmentToEdit?: Assignment | null;
  @Input() set assignment(val: Assignment | null | undefined) {
    this.assignmentToEdit = val;
  }
  @Input() loading = false;
  @Input() schools: School[] = [];

  @Output() formSubmit = new EventEmitter<CreateAssignmentDto | UpdateAssignmentDto>();
  @Output() formCancel = new EventEmitter<void>();

  private readonly api = inject(AssignmentsApiService);
  readonly i18n = I18N_FR;

  readonly roleOptions: { code: RoleCode; label: string }[] = [
    { code: 'platform_admin', label: I18N_FR.roles.platform_admin },
    { code: 'school_admin', label: I18N_FR.roles.school_admin },
    { code: 'staff', label: I18N_FR.roles.staff },
    { code: 'student', label: I18N_FR.roles.student },
    { code: 'guest', label: I18N_FR.roles.guest },
  ];

  selectedUser: User | null = null;
  userSearchQuery = '';
  foundUsers: User[] = [];
  isSearchingUsers = false;
  showUserDropdown = false;

  selectedRoleCode: RoleCode | '' = '';
  selectedSchoolId = '';
  selectedProgramId = '';

  programs: Program[] = [];
  loadingPrograms = false;

  errors: {
    user?: string;
    role?: string;
    school?: string;
    program?: string;
  } = {};

  serverError: string | null = null;

  get isEdit(): boolean {
    return !!this.assignmentToEdit;
  }

  get selectedUserName(): string {
    if (!this.assignmentToEdit) return '';
    return `${this.assignmentToEdit.user.firstName} ${this.assignmentToEdit.user.lastName} (${this.assignmentToEdit.user.email})`;
  }

  get selectedRoleDisplayName(): string {
    if (!this.assignmentToEdit?.role) return '';
    return (
      (this.i18n.roles as Record<string, string>)[this.assignmentToEdit.role.code] ||
      this.assignmentToEdit.role.name
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['assignmentToEdit'] || changes['isOpen']) {
      if (this.isOpen) {
        this.reset();
      }
    }
  }

  reset(): void {
    this.errors = {};
    this.serverError = null;
    this.userSearchQuery = '';
    this.foundUsers = [];
    this.showUserDropdown = false;

    if (this.assignmentToEdit) {
      this.selectedUser = {
        id: this.assignmentToEdit.user.id,
        firstName: this.assignmentToEdit.user.firstName,
        lastName: this.assignmentToEdit.user.lastName,
        email: this.assignmentToEdit.user.email,
        phone: null,
        lastLoginAt: null,
        assignments: [],
        authMethod: 'google',
        status: 'active',
        createdAt: '',
        updatedAt: '',
      };
      this.selectedRoleCode = this.assignmentToEdit.role.code;
      this.selectedSchoolId = this.assignmentToEdit.school?.id || '';
      this.selectedProgramId = this.assignmentToEdit.program?.id || '';
      if (this.selectedSchoolId) {
        this.loadPrograms(this.selectedSchoolId);
      }
    } else {
      this.selectedUser = null;
      this.selectedRoleCode = '';
      this.selectedSchoolId = '';
      this.selectedProgramId = '';
      this.programs = [];
    }
  }

  onSearchUsers(): void {
    const term = this.userSearchQuery.trim();
    if (!term) {
      this.foundUsers = [];
      this.showUserDropdown = false;
      return;
    }

    this.isSearchingUsers = true;
    this.api.searchUsers(term, 10).subscribe({
      next: (res) => {
        this.foundUsers = res.data || [];
        this.showUserDropdown = true;
        this.isSearchingUsers = false;
      },
      error: () => {
        this.foundUsers = [];
        this.isSearchingUsers = false;
      },
    });
  }

  selectUser(u: User): void {
    this.selectedUser = u;
    this.userSearchQuery = '';
    this.foundUsers = [];
    this.showUserDropdown = false;
    delete this.errors.user;
  }

  clearSelectedUser(): void {
    this.selectedUser = null;
  }

  onRoleChange(): void {
    delete this.errors.role;
    delete this.errors.school;
    delete this.errors.program;

    if (this.selectedRoleCode === 'platform_admin') {
      this.selectedSchoolId = '';
      this.selectedProgramId = '';
      this.programs = [];
    } else if (this.selectedRoleCode === 'school_admin' || this.selectedRoleCode === 'guest') {
      this.selectedProgramId = '';
    }
  }

  onSchoolChange(): void {
    delete this.errors.school;
    this.selectedProgramId = '';
    this.programs = [];

    if (this.selectedSchoolId) {
      this.loadPrograms(this.selectedSchoolId);
    }
  }

  loadPrograms(schoolId: string): void {
    this.loadingPrograms = true;
    this.api.getSchoolPrograms(schoolId).subscribe({
      next: (progs) => {
        this.programs = progs || [];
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

    if (!this.selectedUser && !this.isEdit) {
      this.errors.user = this.i18n.assignmentsPage.form.errors.userRequired;
    }

    if (!this.selectedRoleCode && !this.isEdit) {
      this.errors.role = this.i18n.assignmentsPage.form.errors.roleRequired;
    }

    const role = this.selectedRoleCode;

    if (role === 'school_admin' || role === 'staff' || role === 'student') {
      if (!this.selectedSchoolId) {
        this.errors.school = this.i18n.assignmentsPage.form.errors.schoolRequired;
      }
    }

    if (role === 'staff' || role === 'student') {
      if (!this.selectedProgramId) {
        this.errors.program = this.i18n.assignmentsPage.form.errors.programRequired;
      }
    }

    return Object.keys(this.errors).length === 0;
  }

  onSubmit(): void {
    if (!this.validate() || this.loading) {
      return;
    }

    if (this.isEdit) {
      const payload: UpdateAssignmentDto = {
        schoolId: this.selectedSchoolId || undefined,
        programId: this.selectedProgramId || undefined,
      };
      this.formSubmit.emit(payload);
    } else {
      const payload: CreateAssignmentDto = {
        userId: this.selectedUser!.id,
        roleCode: this.selectedRoleCode as RoleCode,
        schoolId: this.selectedSchoolId || undefined,
        programId: this.selectedProgramId || undefined,
      };
      this.formSubmit.emit(payload);
    }
  }

  handleApiError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 409) {
        this.serverError = this.i18n.assignmentsPage.form.errors.conflict;
      } else if (error.status === 403) {
        this.serverError = this.i18n.assignmentsPage.form.errors.forbidden;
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
