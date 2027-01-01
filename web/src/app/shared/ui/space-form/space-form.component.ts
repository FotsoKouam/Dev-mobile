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
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { Space, SpaceScope, SpaceStatus } from '../../../core/api/models/space.model';
import { School, Program } from '../../../core/api/models/school.model';
import { ModalComponent } from '../modal/modal.component';
import { FormFieldComponent } from '../form-field/form-field.component';
import { ToastService } from '../toast/toast.service';
import { I18N_FR } from '../../i18n/fr';

@Component({
  selector: 'app-space-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, FormFieldComponent],
  templateUrl: './space-form.component.html',
  styleUrl: './space-form.component.css',
})
export class SpaceFormComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() spaceToEdit: Space | null = null;
  @Input() initialSchoolId?: string;
  @Input() initialProgramId?: string;

  @Output() formClosed = new EventEmitter<void>();
  @Output() spaceSaved = new EventEmitter<Space>();

  private readonly api = inject(SpacesApiService);
  private readonly toast = inject(ToastService);

  readonly i18n = I18N_FR;

  readonly schools = signal<School[]>([]);
  readonly programs = signal<Program[]>([]);

  readonly selectedSchoolId = signal<string>('');
  readonly name = signal<string>('');
  readonly description = signal<string>('');
  readonly selectedScope = signal<SpaceScope>('school');
  readonly selectedProgramId = signal<string>('');
  readonly selectedRoleCode = signal<string>('');
  readonly status = signal<SpaceStatus>('active');

  readonly loadingSchools = signal<boolean>(false);
  readonly loadingPrograms = signal<boolean>(false);
  readonly loadingSubmit = signal<boolean>(false);

  readonly schoolError = signal<string>('');
  readonly scopeError = signal<string>('');
  readonly programError = signal<string>('');
  readonly roleError = signal<string>('');
  readonly nameError = signal<string>('');
  readonly serverError = signal<string>('');

  get isEditing(): boolean {
    return !!this.spaceToEdit;
  }

  get isSchoolFixed(): boolean {
    return !!this.initialSchoolId;
  }

  ngOnInit(): void {
    this.loadSchools();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.resetForm();
    }
  }

  resetForm(): void {
    this.serverError.set('');
    this.schoolError.set('');
    this.scopeError.set('');
    this.programError.set('');
    this.roleError.set('');
    this.nameError.set('');

    if (this.spaceToEdit) {
      this.selectedSchoolId.set(this.spaceToEdit.school?.id || '');
      this.name.set(this.spaceToEdit.name || '');
      this.description.set(this.spaceToEdit.description || '');
      this.selectedScope.set(this.spaceToEdit.scope || 'school');
      this.selectedProgramId.set(this.spaceToEdit.scopeProgramId || '');
      this.selectedRoleCode.set(this.spaceToEdit.scopeRoleCode || '');
      this.status.set(this.spaceToEdit.status || 'active');

      if (this.spaceToEdit.school?.id) {
        this.loadPrograms(this.spaceToEdit.school.id);
      }
    } else {
      this.name.set('');
      this.description.set('');
      this.selectedScope.set(this.initialProgramId ? 'program' : 'school');
      this.selectedProgramId.set(this.initialProgramId || '');
      this.selectedRoleCode.set('');
      this.status.set('active');

      const sId = this.initialSchoolId || '';
      this.selectedSchoolId.set(sId);

      if (sId) {
        this.loadPrograms(sId);
      } else {
        this.programs.set([]);
      }
    }
  }

  loadSchools(): void {
    this.loadingSchools.set(true);
    this.api.getSchools(100).subscribe({
      next: (page) => {
        this.schools.set(page.data || []);
        this.loadingSchools.set(false);
      },
      error: () => {
        this.schools.set([]);
        this.loadingSchools.set(false);
      },
    });
  }

  loadPrograms(schoolId: string): void {
    if (!schoolId) {
      this.programs.set([]);
      return;
    }
    this.loadingPrograms.set(true);
    this.api.getSchoolPrograms(schoolId).subscribe({
      next: (res) => {
        this.programs.set(res?.data || []);
        this.loadingPrograms.set(false);
      },
      error: () => {
        this.programs.set([]);
        this.loadingPrograms.set(false);
      },
    });
  }

  onSchoolChange(schoolId: string): void {
    this.selectedSchoolId.set(schoolId);
    this.selectedProgramId.set('');
    this.schoolError.set('');
    this.programError.set('');
    this.loadPrograms(schoolId);
  }

  onScopeChange(scope: SpaceScope): void {
    this.selectedScope.set(scope);
    // Changer de portée réinitialise la cible
    this.selectedProgramId.set('');
    this.selectedRoleCode.set('');
    this.scopeError.set('');
    this.programError.set('');
    this.roleError.set('');
  }

  onProgramChange(programId: string): void {
    this.selectedProgramId.set(programId);
    this.programError.set('');
  }

  onRoleChange(roleCode: string): void {
    this.selectedRoleCode.set(roleCode);
    this.roleError.set('');
  }

  validate(): boolean {
    let isValid = true;
    this.schoolError.set('');
    this.scopeError.set('');
    this.programError.set('');
    this.roleError.set('');
    this.nameError.set('');
    this.serverError.set('');

    if (!this.selectedSchoolId()) {
      this.schoolError.set(this.i18n.spaceForm.errors.schoolRequired);
      isValid = false;
    }

    const trimmedName = this.name().trim();
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 150) {
      this.nameError.set(this.i18n.spaceForm.errors.nameRequired);
      isValid = false;
    }

    if (!this.isEditing) {
      const scope = this.selectedScope();
      if (!scope) {
        this.scopeError.set(this.i18n.spaceForm.errors.scopeRequired);
        isValid = false;
      } else if (scope === 'program') {
        if (!this.selectedProgramId()) {
          this.programError.set(this.i18n.spaceForm.errors.programRequired);
          isValid = false;
        }
      } else if (scope === 'role') {
        if (!this.selectedRoleCode()) {
          this.roleError.set(this.i18n.spaceForm.errors.roleRequired);
          isValid = false;
        }
      }
    }

    return isValid;
  }

  onSubmit(): void {
    if (!this.validate()) {
      return;
    }

    this.loadingSubmit.set(true);

    if (this.isEditing && this.spaceToEdit) {
      this.api
        .updateSpace(this.spaceToEdit.id, {
          name: this.name().trim(),
          description: this.description().trim() || undefined,
          status: this.status(),
        })
        .subscribe({
          next: (updated) => {
            this.loadingSubmit.set(false);
            this.toast.success(this.i18n.spaceForm.toastUpdated);
            this.spaceSaved.emit(updated);
            this.formClosed.emit();
          },
          error: (err) => {
            this.loadingSubmit.set(false);
            this.handleError(err);
          },
        });
    } else {
      this.api
        .createSpace(this.selectedSchoolId(), {
          name: this.name().trim(),
          description: this.description().trim() || undefined,
          scope: this.selectedScope(),
          programId: this.selectedScope() === 'program' ? this.selectedProgramId() : undefined,
          roleCode: this.selectedScope() === 'role' ? this.selectedRoleCode() : undefined,
        })
        .subscribe({
          next: (created) => {
            this.loadingSubmit.set(false);
            this.toast.success(this.i18n.spaceForm.toastCreated);
            this.spaceSaved.emit(created);
            this.formClosed.emit();
          },
          error: (err) => {
            this.loadingSubmit.set(false);
            this.handleError(err);
          },
        });
    }
  }

  handleError(err: any): void {
    if (err?.status === 409) {
      this.nameError.set(this.i18n.spaceForm.errors.conflictName);
    } else if (err?.status === 403) {
      this.serverError.set(this.i18n.spaceForm.errors.forbidden);
    } else if (err?.status === 404) {
      this.serverError.set(this.i18n.spaceForm.errors.notFoundProgram);
      if (this.selectedSchoolId()) {
        this.loadPrograms(this.selectedSchoolId());
      }
    } else if (err?.status === 400) {
      const msg = err.error?.message;
      this.serverError.set(Array.isArray(msg) ? msg.join(', ') : msg || 'Données invalides.');
    } else {
      this.serverError.set(this.i18n.spaceForm.errors.networkError);
    }
  }

  onCancel(): void {
    this.formClosed.emit();
  }
}
