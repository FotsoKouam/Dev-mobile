import { Component, input, output } from '@angular/core';
import { I18N_FR } from '../../i18n/fr';

@Component({
  selector: 'app-selection-bar',
  standalone: true,
  templateUrl: './selection-bar.component.html',
  styleUrl: './selection-bar.component.css',
})
export class SelectionBarComponent {
  readonly count = input.required<number>();
  readonly cleared = output<void>();
  readonly i18n = I18N_FR.selection;
}
