import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserRole } from '../../../core/api/models/user.model';
import { I18N_FR } from '../../i18n/fr';

@Component({
  selector: 'app-role-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './role-badge.component.html',
  styleUrl: './role-badge.component.css',
})
export class RoleBadgeComponent {
  @Input({ required: true }) role!: UserRole;

  get label(): string {
    return (I18N_FR.roles as Record<string, string>)[this.role] || this.role;
  }
}

