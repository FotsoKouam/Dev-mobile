import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { LoadStateComponent } from '../../../shared/ui/load-state/load-state.component';
import { SpaceAccessComponent } from '../../../shared/ui/space-access/space-access.component';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-document-access',
  standalone: true,
  imports: [LoadStateComponent, SpaceAccessComponent],
  templateUrl: './document-access.component.html',
  styleUrl: './document-access.component.css',
})
export class DocumentAccessComponent {
  readonly spaceId = input.required<string>();
  private readonly api = inject(SpacesApiService);
  readonly i18n = I18N_FR.documentsPage.detail.accessTab;
  readonly space = rxResource({
    params: () => this.spaceId(),
    stream: ({ params }) => this.api.getSpace(params),
  });
}
