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
import { RouterLink } from '@angular/router';
import { SidePanelComponent } from '../../../shared/ui/side-panel/side-panel.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { Role } from '../../../core/api/models/role.model';
import { User } from '../../../core/api/models/user.model';
import { RolesApiService } from '../../../core/api/roles-api.service';
import { I18N_FR } from '../../../shared/i18n/fr';

export type RoleDetailTab = 'informations' | 'permissions' | 'utilisateurs';

@Component({
  selector: 'app-role-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    SidePanelComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './role-detail.component.html',
  styleUrl: './role-detail.component.css',
})
export class RoleDetailComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() role?: Role | null;
  @Input() activeTab: RoleDetailTab = 'permissions';
  @Input() canManageRoles = false;

  @Output() closeDetail = new EventEmitter<void>();
  @Output() tabChange = new EventEmitter<RoleDetailTab>();
  @Output() editRole = new EventEmitter<Role>();
  @Output() statusAction = new EventEmitter<Role>();

  private readonly api = inject(RolesApiService);
  readonly i18n = I18N_FR;

  readonly currentTab = signal<RoleDetailTab>('permissions');
  readonly users = signal<User[]>([]);
  readonly loadingUsers = signal<boolean>(false);

  private currentRoleUsersCode?: string;

  readonly allPermissions: { code: string; label: string }[] = [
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

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['role']) {
      this.currentRoleUsersCode = undefined;
      this.users.set([]);
      if (this.currentTab() === 'utilisateurs' && this.role) {
        this.loadUsers();
      }
    }
    if (changes['activeTab']) {
      this.currentTab.set(this.activeTab);
      if (this.activeTab === 'utilisateurs' && this.role) {
        this.loadUsers();
      }
    }
  }

  get roleDisplayName(): string {
    if (!this.role) return '';
    return (I18N_FR.roles as Record<string, string>)[this.role.code] || this.role.name;
  }

  get roleScopeText(): string {
    if (!this.role) return '';
    switch (this.role.code) {
      case 'platform_admin':
        return this.i18n.rolesPage.scopes.allSchools;
      case 'school_admin':
        return this.i18n.rolesPage.scopes.school;
      case 'staff':
      case 'student':
        return this.i18n.rolesPage.scopes.program;
      case 'guest':
        return this.i18n.rolesPage.scopes.sharedSpaces;
      default:
        return this.role.scope || this.i18n.rolesPage.scopes.custom;
    }
  }

  get formattedCreatedAt(): string {
    if (!this.role?.createdAt) return '—';
    try {
      const d = new Date(this.role.createdAt);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return this.role.createdAt;
    }
  }

  get formattedUpdatedAt(): string {
    if (!this.role?.updatedAt) return '—';
    try {
      const d = new Date(this.role.updatedAt);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return this.role.updatedAt;
    }
  }

  hasPermission(code: string): boolean {
    if (!this.role?.permissions) return false;
    return this.role.permissions.includes(code);
  }

  selectTab(tab: RoleDetailTab): void {
    this.activeTab = tab;
    this.currentTab.set(tab);
    this.tabChange.emit(tab);
    if (tab === 'utilisateurs') {
      this.loadUsers();
    }
  }

  loadUsers(): void {
    if (!this.role) return;
    if (this.currentRoleUsersCode === this.role.code && this.users().length > 0) return;

    this.loadingUsers.set(true);
    this.currentRoleUsersCode = this.role.code;
    this.api.getUsersByRole(this.role.code, 5).subscribe({
      next: (res) => {
        this.users.set(res.data || []);
        this.loadingUsers.set(false);
      },
      error: () => {
        this.users.set([]);
        this.loadingUsers.set(false);
      },
    });
  }

  getUserInitials(user: User): string {
    const f = user.firstName?.[0] || '';
    const l = user.lastName?.[0] || '';
    return (f + l).toUpperCase() || 'U';
  }

  close(): void {
    this.closeDetail.emit();
  }
}

