import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { I18N_FR } from '../../i18n/fr';
import { LoadStateComponent } from '../load-state/load-state.component';
import { spaceTarget } from '../space-target';

@Component({
  selector: 'app-accessible-spaces',
  standalone: true,
  imports: [LoadStateComponent],
  templateUrl: './accessible-spaces.component.html',
  styleUrl: './accessible-spaces.component.css',
})
export class AccessibleSpacesComponent {
  readonly userId = input.required<string>();
  private readonly api = inject(SpacesApiService);
  readonly i18n = I18N_FR.spaceAccess;
  readonly target = spaceTarget;
  readonly spaces = rxResource({
    params: () => this.userId(),
    stream: ({ params }) => this.api.getAccessibleSpaces(params),
  });
}
