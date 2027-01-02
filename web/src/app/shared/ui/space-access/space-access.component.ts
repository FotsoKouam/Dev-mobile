import { Component, effect, inject, input, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import { Space } from '../../../core/api/models/space.model';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { PagedList } from '../../../core/paged-list';
import { I18N_FR } from '../../i18n/fr';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { LoadStateComponent } from '../load-state/load-state.component';
import { PeopleListComponent, Person } from '../people-list/people-list.component';
import { spaceTarget } from '../space-target';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-space-access',
  standalone: true,
  imports: [EmptyStateComponent, LoadStateComponent, PeopleListComponent],
  templateUrl: './space-access.component.html',
  styleUrl: './space-access.component.css',
})
export class SpaceAccessComponent {
  readonly space = input.required<Space>();
  private readonly api = inject(SpacesApiService);
  private readonly router = inject(Router);
  readonly i18n = I18N_FR.spaceAccess;
  readonly target = spaceTarget;
  readonly users = new PagedList<Person>((page) =>
    this.api.getUsersWithAccess(this.space().id, page, PAGE_SIZE),
  );

  constructor() {
    effect(() => {
      this.space();
      untracked(() => this.users.reload());
    });
  }

  open(person: Person): void {
    void this.router.navigate(['/users'], { queryParams: { user: person.id } });
  }
}
