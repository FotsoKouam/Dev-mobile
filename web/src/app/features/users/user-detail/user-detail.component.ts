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
import { Router } from '@angular/router';
import { SidePanelComponent } from '../../../shared/ui/side-panel/side-panel.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { RoleBadgeComponent } from '../../../shared/ui/role-badge/role-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { AccessibleSpacesComponent } from '../../../shared/ui/accessible-spaces/accessible-spaces.component';
import { HistoryComponent } from '../../../shared/ui/history/history.component';
import { User, UserRole, UserAssignmentItem } from '../../../core/api/models/user.model';
import { I18N_FR } from '../../../shared/i18n/fr';

export type UserDetailTab = 'informations' | 'roles' | 'affectations' | 'historique';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [
    CommonModule,
    SidePanelComponent,
    StatusBadgeComponent,
    RoleBadgeComponent,
    EmptyStateComponent,
    AccessibleSpacesComponent,
    HistoryComponent,
  ],
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.css',
})
export class UserDetailComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() user?: User | null;
  @Input() activeTab: UserDetailTab = 'informations';
  @Input() canManageUsers = false;
  @Input() isCurrentConnectedUser = false;

  @Output() closeDetail = new EventEmitter<void>();
  @Output() tabChange = new EventEmitter<UserDetailTab>();
  @Output() editUser = new EventEmitter<User>();
  @Output() statusAction = new EventEmitter<User>();

  private readonly router = inject(Router);
  readonly i18n = I18N_FR;

  readonly currentTab = signal<UserDetailTab>('informations');
  readonly assignments = signal<UserAssignmentItem[]>([]);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user']) {
      this.assignments.set(this.user?.assignments || []);
    }
    if (changes['activeTab']) {
      this.currentTab.set(this.activeTab);
    }
  }

  get fullName(): string {
    if (!this.user) return '';
    return `${this.user.firstName} ${this.user.lastName}`.trim();
  }

  get userInitials(): string {
    if (!this.user) return '';
    const first = this.user.firstName?.[0] || '';
    const last = this.user.lastName?.[0] || '';
    return (first + last).toUpperCase() || 'U';
  }

  get primaryRole(): UserRole | null {
    if (!this.user?.assignments || this.user.assignments.length === 0) return null;
    return this.user.assignments[0].role.code;
  }

  get rolePermissions(): string[] {
    const role = this.primaryRole;
    if (!role) return [];
    // Mappage des permissions connues d'après glossaire
    switch (role) {
      case 'platform_admin':
        return [
          this.i18n.permissions.manage_schools,
          this.i18n.permissions.manage_programs,
          this.i18n.permissions.manage_users,
          this.i18n.permissions.manage_roles,
          this.i18n.permissions.manage_assignments,
          this.i18n.permissions.manage_documents,
          this.i18n.permissions.view_audit_logs,
        ];
      case 'school_admin':
        return [
          this.i18n.permissions.manage_programs,
          this.i18n.permissions.create_institutional_space,
          this.i18n.permissions.manage_users,
          this.i18n.permissions.manage_assignments,
        ];
      case 'staff':
        return [
          this.i18n.permissions.add_document,
          this.i18n.permissions.replace_or_delete_document,
          this.i18n.permissions.view_accessible_documents,
        ];
      case 'student':
      case 'guest':
        return [this.i18n.permissions.view_accessible_documents];
      default:
        return [];
    }
  }

  get formattedLastLogin(): string {
    if (!this.user?.lastLoginAt) return this.i18n.users.table.never;
    try {
      const d = new Date(this.user.lastLoginAt);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return this.user.lastLoginAt;
    }
  }

  get formattedCreatedAt(): string {
    if (!this.user?.createdAt) return '—';
    try {
      const d = new Date(this.user.createdAt);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return this.user.createdAt;
    }
  }

  selectTab(tab: UserDetailTab): void {
    this.activeTab = tab;
    this.currentTab.set(tab);
    this.tabChange.emit(tab);
  }

  openAssignments(): void {
    void this.router.navigate(['/assignments'], { queryParams: { search: this.user?.email } });
  }

  close(): void {
    this.closeDetail.emit();
  }
}
