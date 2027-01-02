import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import { User } from '../../../core/api/models/user.model';
import { UsersApiService } from '../../../core/api/users-api.service';
import { PagedList } from '../../../core/paged-list';
import { I18N_FR } from '../../../shared/i18n/fr';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { LoadStateComponent } from '../../../shared/ui/load-state/load-state.component';
import { PeopleListComponent, Person } from '../../../shared/ui/people-list/people-list.component';

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

@Component({
  selector: 'app-school-users',
  standalone: true,
  imports: [EmptyStateComponent, LoadStateComponent, PeopleListComponent],
  templateUrl: './school-users.component.html',
  styleUrl: './school-users.component.css',
})
export class SchoolUsersComponent {
  readonly schoolId = input.required<string>();
  private readonly api = inject(UsersApiService);
  private readonly router = inject(Router);
  readonly i18n = I18N_FR.schools.detail.usersTab;
  readonly search = signal('');
  readonly users = new PagedList<Person>((page) =>
    this.api
      .getUsers({ schoolId: this.schoolId(), search: this.search().trim(), page, limit: PAGE_SIZE })
      .pipe(map(({ data, meta }) => ({ meta, data: data.map((user) => this.toPerson(user)) }))),
  );

  constructor() {
    effect((onCleanup) => {
      this.schoolId();
      const delay = this.search() ? SEARCH_DELAY_MS : 0;
      const timer = setTimeout(() => untracked(() => this.users.reload()), delay);
      onCleanup(() => clearTimeout(timer));
    });
  }

  open(person: Person): void {
    void this.router.navigate(['/users'], { queryParams: { user: person.id } });
  }

  openAll(): void {
    void this.router.navigate(['/users'], { queryParams: { schoolId: this.schoolId() } });
  }

  private toPerson({ id, firstName, lastName, email, status, assignments }: User): Person {
    const assignment = assignments.find(({ school }) => school?.id === this.schoolId());
    return { id, firstName, lastName, email, status, roleCode: assignment?.role.code ?? null, detail: assignment?.program?.name };
  }
}
