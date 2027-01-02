import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../core/session.service';
import { AuthService } from '../../core/auth.service';
import { I18N_FR } from '../i18n/fr';
import { ConfirmDialogComponent } from '../ui/confirm-dialog/confirm-dialog.component';
import { ToastComponent } from '../ui/toast/toast.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ConfirmDialogComponent, ToastComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent {
  @Input() pageTitle = '';
  @Input() pageSubtitle = '';
  @Input() pageIcon?: 'school' | 'program' | 'user' | 'space' | 'document' | 'assignment' | 'audit' | 'shield' | 'clock' | 'dashboard';

  private readonly sessionService = inject(SessionService);
  private readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  readonly i18n = I18N_FR;
  readonly confirmingLogout = signal(false);

  get canAccessSchools(): boolean {
    return (
      this.sessionService.hasPermission('manage_schools') ||
      this.sessionService.hasPermission('manage_programs')
    );
  }

  get canAccessUsers(): boolean {
    return (
      this.sessionService.hasPermission('manage_users') ||
      this.sessionService.hasPermission('manage_assignments')
    );
  }

  get canAccessRoles(): boolean {
    return this.sessionService.hasPermission('manage_roles');
  }

  get canAccessAssignments(): boolean {
    return this.sessionService.hasPermission('manage_assignments');
  }

  get canAccessDocuments(): boolean {
    return (
      this.sessionService.hasPermission('manage_programs') ||
      this.sessionService.hasPermission('add_document') ||
      this.sessionService.hasPermission('create_institutional_space')
    );
  }

  get canAccessAssistance(): boolean {
    return this.sessionService.hasPermission('manage_spaces');
  }

  get canAccessAudit(): boolean {
    return (
      this.sessionService.hasPermission('view_audit_log') ||
      this.sessionService.hasPermission('view_audit_logs')
    );
  }

  get userName(): string {
    const user = this.sessionService.user();
    if (!user) return 'Admin Fatso';
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    return fullName || user.email || 'Admin Fatso';
  }

  get userInitials(): string {
    const name = this.userName;
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (name.substring(0, 2) || 'AF').toUpperCase();
  }

  get currentDate(): string {
    const d = new Date();
    const str = d.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    // ex: "jeu. 12 sept. 2025"
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  get currentTime(): string {
    const d = new Date();
    return d.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  searchUser(term: string): void {
    void this.router.navigate(['/users'], { queryParams: { search: term.trim() || null } });
  }

  logout(): void {
    this.confirmingLogout.set(false);
    this.authService.logout().subscribe();
  }
}

