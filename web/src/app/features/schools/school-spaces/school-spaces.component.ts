import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Space } from '../../../core/api/models/space.model';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { SessionService } from '../../../core/session.service';
import { I18N_FR } from '../../../shared/i18n/fr';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { LoadStateComponent } from '../../../shared/ui/load-state/load-state.component';
import { SpaceAccessComponent } from '../../../shared/ui/space-access/space-access.component';
import { SpaceFormComponent } from '../../../shared/ui/space-form/space-form.component';
import { spaceTarget } from '../../../shared/ui/space-target';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';

const MAX_SPACES = 100;

@Component({
  selector: 'app-school-spaces',
  standalone: true,
  imports: [EmptyStateComponent, LoadStateComponent, SpaceAccessComponent, SpaceFormComponent, StatusBadgeComponent],
  templateUrl: './school-spaces.component.html',
  styleUrl: './school-spaces.component.css',
})
export class SchoolSpacesComponent {
  readonly schoolId = input.required<string>();
  private readonly api = inject(SpacesApiService);
  private readonly router = inject(Router);
  readonly canManage = inject(SessionService).hasPermission('manage_spaces');
  readonly i18n = I18N_FR.schools.detail.spacesTab;
  readonly target = spaceTarget;
  readonly openedId = signal<string | null>(null);
  readonly editing = signal<Space | null>(null);
  readonly formOpen = signal(false);

  readonly page = rxResource({
    params: () => this.schoolId(),
    stream: ({ params }) => this.api.getSpaces({ schoolId: params, limit: MAX_SPACES }),
  });
  readonly spaces = computed(() => (this.page.hasValue() ? this.page.value().data : []));

  toggleAccess({ id }: Space): void {
    this.openedId.update((openedId) => (openedId === id ? null : id));
  }

  openDocuments({ id }: Space): void {
    void this.router.navigate(['/documents'], { queryParams: { spaceId: id, schoolId: this.schoolId() } });
  }

  openForm(space: Space | null): void {
    this.editing.set(space);
    this.formOpen.set(true);
  }

  onSaved(): void {
    this.formOpen.set(false);
    this.page.reload();
  }
}
