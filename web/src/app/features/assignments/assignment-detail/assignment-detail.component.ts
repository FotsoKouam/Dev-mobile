import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  signal,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidePanelComponent } from '../../../shared/ui/side-panel/side-panel.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { RoleBadgeComponent } from '../../../shared/ui/role-badge/role-badge.component';
import { AccessibleSpacesComponent } from '../../../shared/ui/accessible-spaces/accessible-spaces.component';
import { HistoryComponent } from '../../../shared/ui/history/history.component';
import { Assignment } from '../../../core/api/models/assignment.model';
import { UserAssignmentItem } from '../../../core/api/models/user.model';
import { AssignmentsApiService } from '../../../core/api/assignments-api.service';
import { I18N_FR } from '../../../shared/i18n/fr';

export type AssignmentDetailTab = 'assignment' | 'history';

@Component({
  selector: 'app-assignment-detail',
  standalone: true,
  imports: [
    CommonModule,
    SidePanelComponent,
    StatusBadgeComponent,
    RoleBadgeComponent,
    AccessibleSpacesComponent,
    HistoryComponent,
  ],
  templateUrl: './assignment-detail.component.html',
  styleUrl: './assignment-detail.component.css',
})
export class AssignmentDetailComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() assignment: Assignment | null = null;
  @Input() activeTab: AssignmentDetailTab = 'assignment';
  @Input() canManageAssignments = false;
  @Input() currentSessionUserId: string | null = null;

  @Output() closeDetail = new EventEmitter<void>();
  @Output() tabChange = new EventEmitter<AssignmentDetailTab>();
  @Output() editAssignment = new EventEmitter<Assignment>();
  @Output() removeAssignment = new EventEmitter<Assignment>();

  private readonly api = inject(AssignmentsApiService);
  readonly i18n = I18N_FR;

  readonly currentTab = signal<AssignmentDetailTab>('assignment');
  readonly otherAssignments = signal<UserAssignmentItem[]>([]);
  readonly loadingOtherAssignments = signal<boolean>(false);

  private lastLoadedUserId?: string;

  get userFullName(): string {
    if (!this.assignment?.user) return '';
    return `${this.assignment.user.firstName} ${this.assignment.user.lastName}`;
  }

  get userInitials(): string {
    if (!this.assignment?.user) return '';
    const f = this.assignment.user.firstName?.[0] || '';
    const l = this.assignment.user.lastName?.[0] || '';
    return (f + l).toUpperCase() || 'U';
  }

  get isSelfAdmin(): boolean {
    if (!this.assignment || !this.currentSessionUserId) return false;
    const isSameUser = this.assignment.user.id === this.currentSessionUserId;
    const isAdmin =
      this.assignment.role.code === 'platform_admin' ||
      this.assignment.role.code === 'school_admin';
    return isSameUser && isAdmin;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['assignment']) {
      this.lastLoadedUserId = undefined;
      this.otherAssignments.set([]);
      if (this.assignment && this.isOpen) {
        this.loadOtherAssignments();
      }
    }
    if (changes['activeTab']) {
      this.currentTab.set(this.activeTab);
    }
  }

  selectTab(tab: AssignmentDetailTab): void {
    this.activeTab = tab;
    this.currentTab.set(tab);
    this.tabChange.emit(tab);
  }

  loadOtherAssignments(): void {
    if (!this.assignment?.user?.id) return;
    const userId = this.assignment.user.id;
    if (this.lastLoadedUserId === userId) return;

    this.loadingOtherAssignments.set(true);
    this.lastLoadedUserId = userId;

    this.api.getUser(userId).subscribe({
      next: (user) => {
        const others = (user.assignments || []).filter(
          (a) => a.id !== this.assignment?.id
        );
        this.otherAssignments.set(others);
        this.loadingOtherAssignments.set(false);
      },
      error: () => {
        this.otherAssignments.set([]);
        this.loadingOtherAssignments.set(false);
      },
    });
  }

  onEdit(): void {
    if (this.assignment) {
      this.editAssignment.emit(this.assignment);
    }
  }

  onRemove(): void {
    if (this.assignment && !this.isSelfAdmin) {
      this.removeAssignment.emit(this.assignment);
    }
  }

  close(): void {
    this.closeDetail.emit();
  }
}
