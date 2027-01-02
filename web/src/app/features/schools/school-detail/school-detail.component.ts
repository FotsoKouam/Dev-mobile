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
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { SchoolsApiService } from '../../../core/api/schools-api.service';
import { School, Program, Page, PageMeta } from '../../../core/api/models/school.model';
import { SchoolUsersComponent } from '../school-users/school-users.component';
import { SchoolSpacesComponent } from '../school-spaces/school-spaces.component';
import { SchoolSettingsComponent } from '../school-settings/school-settings.component';
import { I18N_FR } from '../../../shared/i18n/fr';

export type DetailTab = 'info' | 'programs' | 'users' | 'spaces' | 'settings';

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
    SchoolUsersComponent,
    SchoolSpacesComponent,
    SchoolSettingsComponent,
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
  @Output() schoolSaved = new EventEmitter<School>();
  @Output() addProgram = new EventEmitter<void>();
  @Output() editProgram = new EventEmitter<Program>();

  private readonly api = inject(SchoolsApiService);
  readonly i18n = I18N_FR;

  readonly programs = signal<Program[]>([]);
  readonly programsMeta = signal<PageMeta | undefined>(undefined);
  readonly loadingPrograms = signal<boolean>(false);
  readonly selectedProgram = signal<Program | null>(null);

  readonly showDeactivateConfirm = signal<boolean>(false);

  // Identifiant de l'école dont les filières sont en cours de chargement
  private currentProgramSchoolId?: string;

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
      }
    }

    if (this.isOpen && this.school) {
      if (this.activeTab === 'programs') {
        this.loadPrograms();
      }
    }
  }

  selectTab(tab: DetailTab): void {
    this.activeTab = tab;
    this.tabChange.emit(tab);
    if (tab === 'programs' && this.school) {
      this.loadPrograms();
    }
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
    const toggle = event.target as HTMLInputElement;
    const activate = toggle.checked;
    if (!activate) toggle.checked = true;
    this.requestStatus(activate);
  }

  requestStatus(activate: boolean): void {
    if (!activate) this.showDeactivateConfirm.set(true);
    else if (this.school) this.statusChange.emit({ id: this.school.id, status: 'active' });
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
