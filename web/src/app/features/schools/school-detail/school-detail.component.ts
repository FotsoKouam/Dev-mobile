import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidePanelComponent } from '../../../shared/ui/side-panel/side-panel.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { TypeBadgeComponent } from '../../../shared/ui/type-badge/type-badge.component';
import { DataTableComponent, ColumnDef } from '../../../shared/ui/data-table/data-table.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { SchoolsApiService } from '../../../core/api/schools-api.service';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { School, Program, Page, PageMeta } from '../../../core/api/models/school.model';
import { Space } from '../../../core/api/models/space.model';
import { SpaceFormComponent } from '../../../shared/ui/space-form/space-form.component';
import { SessionService } from '../../../core/session.service';
import { I18N_FR } from '../../../shared/i18n/fr';

export type DetailTab = 'info' | 'programs' | 'users' | 'spaces';

@Component({
  selector: 'app-school-detail',
  standalone: true,
  imports: [
    CommonModule,
    SidePanelComponent,
    StatusBadgeComponent,
    TypeBadgeComponent,
    EmptyStateComponent,
    ModalComponent,
    SpaceFormComponent,
  ],
  templateUrl: './school-detail.component.html',
  styleUrl: './school-detail.component.css',
})
export class SchoolDetailComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() school?: School | null;
  @Input() activeTab: DetailTab = 'info';
  @Input() canManageSchools = false;
  @Input() canManagePrograms = false;

  @Output() closeDetail = new EventEmitter<void>();
  @Output() tabChange = new EventEmitter<DetailTab>();
  @Output() editSchool = new EventEmitter<School>();
  @Output() statusChange = new EventEmitter<{ id: string; status: 'active' | 'inactive' }>();
  @Output() addProgram = new EventEmitter<void>();
  @Output() editProgram = new EventEmitter<Program>();

  private readonly api = inject(SchoolsApiService);
  private readonly spacesApi = inject(SpacesApiService);
  private readonly sessionService = inject(SessionService);
  readonly i18n = I18N_FR;

  readonly programs = signal<Program[]>([]);
  readonly programsMeta = signal<PageMeta | undefined>(undefined);
  readonly loadingPrograms = signal<boolean>(false);
  readonly selectedProgram = signal<Program | null>(null);

  readonly schoolSpaces = signal<Space[]>([]);
  readonly loadingSpaces = signal<boolean>(false);
  readonly showSpaceModal = signal<boolean>(false);
  readonly spaceToEdit = signal<Space | null>(null);

  readonly showDeactivateConfirm = signal<boolean>(false);

  // Identifiant de l'école dont les filières sont en cours de chargement
  private currentProgramSchoolId?: string;
  private currentSpaceSchoolId?: string;

  get canManageSpaces(): boolean {
    return this.sessionService.hasPermission('manage_spaces');
  }

  getSpaceScopeLabel(space: Space): string {
    switch (space.scope) {
      case 'school':
        return this.i18n.spaceForm.scopes.school;
      case 'program':
        return this.i18n.spaceForm.scopes.program;
      case 'role':
        return this.i18n.spaceForm.scopes.role;
      case 'individual':
        return this.i18n.spaceForm.scopes.individual;
      default:
        return space.scope || '';
    }
  }

  getSpaceTargetLabel(space: Space): string | null {
    if (space.scope === 'program') {
      return space.scopeProgram?.name || null;
    }
    if (space.scope === 'role') {
      if (space.scopeRoleCode === 'staff') return this.i18n.spaceForm.roles.staff;
      if (space.scopeRoleCode === 'admin_staff') return this.i18n.spaceForm.roles.admin_staff;
      return space.scopeRoleCode || null;
    }
    return null;
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Réinitialiser les filières et espaces quand on change d'école
    if (changes['school']) {
      const prevId = changes['school'].previousValue?.id;
      const newId = changes['school'].currentValue?.id;
      if (prevId !== newId) {
        this.programs.set([]);
        this.selectedProgram.set(null);
        this.programsMeta.set(undefined);
        this.currentProgramSchoolId = undefined;
        this.schoolSpaces.set([]);
        this.spaceToEdit.set(null);
        this.currentSpaceSchoolId = undefined;
      }
    }

    if (this.isOpen && this.school) {
      if (this.activeTab === 'programs') {
        this.loadPrograms();
      } else if (this.activeTab === 'spaces') {
        this.loadSchoolSpaces();
      }
    }
  }

  selectTab(tab: DetailTab): void {
    this.activeTab = tab;
    this.tabChange.emit(tab);
    if (tab === 'programs' && this.school) {
      this.loadPrograms();
    } else if (tab === 'spaces' && this.school) {
      this.loadSchoolSpaces();
    }
  }

  loadSchoolSpaces(): void {
    if (!this.school) return;
    if (this.loadingSpaces() && this.currentSpaceSchoolId === this.school.id) return;

    this.loadingSpaces.set(true);
    this.currentSpaceSchoolId = this.school.id;
    this.spacesApi.getSpaces({ schoolId: this.school.id, limit: 50 }).subscribe({
      next: (page) => {
        this.schoolSpaces.set(page.data || []);
        this.loadingSpaces.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement des espaces:', err);
        this.schoolSpaces.set([]);
        this.loadingSpaces.set(false);
      },
    });
  }

  openCreateSpaceModal(): void {
    this.spaceToEdit.set(null);
    this.showSpaceModal.set(true);
  }

  openEditSpaceModal(space: Space): void {
    this.spaceToEdit.set(space);
    this.showSpaceModal.set(true);
  }

  onSpaceSaved(): void {
    this.showSpaceModal.set(false);
    this.currentSpaceSchoolId = undefined;
    this.loadSchoolSpaces();
  }

  loadPrograms(): void {
    if (!this.school) return;
    // Éviter les doubles chargements pour la même école
    if (this.loadingPrograms() && this.currentProgramSchoolId === this.school.id) return;

    this.loadingPrograms.set(true);
    this.currentProgramSchoolId = this.school.id;
    this.api.getPrograms(this.school.id, { limit: 50 }).subscribe({
      next: (res) => {
        this.programs.set(res.data || []);
        this.programsMeta.set(res.meta);
        this.loadingPrograms.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement des filières:', err);
        this.loadingPrograms.set(false);
      },
    });
  }

  onSelectProgram(prog: Program): void {
    this.selectedProgram.set(this.selectedProgram()?.id === prog.id ? null : prog);
  }

  onStatusToggleChange(event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    if (!isChecked) {
      // Confirmer avant de désactiver
      (event.target as HTMLInputElement).checked = true; // Garder coché jusqu'à confirmation
      this.showDeactivateConfirm.set(true);
    } else {
      if (this.school) {
        this.statusChange.emit({ id: this.school.id, status: 'active' });
      }
    }
  }

  confirmDeactivate(): void {
    this.showDeactivateConfirm.set(false);
    if (this.school) {
      this.statusChange.emit({ id: this.school.id, status: 'inactive' });
    }
  }

  close(): void {
    this.closeDetail.emit();
  }
}
