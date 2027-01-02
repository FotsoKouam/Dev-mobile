import { Component, input, output } from '@angular/core';
import { UserRole, UserStatus } from '../../../core/api/models/user.model';
import { I18N_FR } from '../../i18n/fr';
import { RoleBadgeComponent } from '../role-badge/role-badge.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleCode: UserRole | null;
  status?: UserStatus;
  detail?: string;
}

@Component({
  selector: 'app-people-list',
  standalone: true,
  imports: [RoleBadgeComponent, StatusBadgeComponent],
  templateUrl: './people-list.component.html',
  styleUrl: './people-list.component.css',
})
export class PeopleListComponent {
  readonly people = input.required<Person[]>();
  readonly total = input.required<number>();
  readonly loadingMore = input(false);
  readonly more = output<void>();
  readonly picked = output<Person>();
  readonly i18n = I18N_FR.peopleList;

  initials({ firstName, lastName }: Person): string {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }
}
