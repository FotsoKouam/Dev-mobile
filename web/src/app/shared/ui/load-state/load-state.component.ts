import { Component, input, output } from '@angular/core';
import { I18N_FR } from '../../i18n/fr';

@Component({
  selector: 'app-load-state',
  standalone: true,
  imports: [],
  templateUrl: './load-state.component.html',
  styleUrl: './load-state.component.css',
})
export class LoadStateComponent {
  readonly failed = input(false);
  readonly retry = output<void>();
  readonly i18n = I18N_FR.common;
}
