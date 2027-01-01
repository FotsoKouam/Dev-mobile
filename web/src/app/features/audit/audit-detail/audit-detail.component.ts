import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidePanelComponent } from '../../../shared/ui/side-panel/side-panel.component';
import { AuditLogItem } from '../../../core/api/models/audit.model';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-audit-detail',
  standalone: true,
  imports: [CommonModule, SidePanelComponent],
  templateUrl: './audit-detail.component.html',
  styleUrl: './audit-detail.component.css',
})
export class AuditDetailComponent {
  @Input() isOpen = false;
  @Input() auditLog: AuditLogItem | null = null;
  @Output() panelClosed = new EventEmitter<void>();

  readonly i18n = I18N_FR;

  formatActionLabel(action: string): string {
    switch (action) {
      case 'login_success':
        return this.i18n.auditPage.filters.loginSuccess;
      case 'login_failure':
        return this.i18n.auditPage.filters.loginFailure;
      case 'logout':
        return this.i18n.auditPage.filters.logout;
      default:
        return action;
    }
  }

  formatRole(roleCode?: string | null): string {
    if (!roleCode) return '';
    const rolesMap: Record<string, string> = {
      platform_admin: this.i18n.roles.platform_admin,
      school_admin: this.i18n.roles.school_admin,
      staff: this.i18n.roles.staff,
      student: this.i18n.roles.student,
    };
    return rolesMap[roleCode] || roleCode;
  }

  formatDateTime(isoStr?: string): string {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  }

  onClose(): void {
    this.panelClosed.emit();
  }
}
