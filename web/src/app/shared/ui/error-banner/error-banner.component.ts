import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-error-banner',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './error-banner.component.html',
  styleUrl: './error-banner.component.css',
})
export class ErrorBannerComponent {
  @Input() message = 'Impossible de charger les données.';
  @Input() showRetry = true;
  @Input() retryLabel = 'Réessayer';

  @Output() retry = new EventEmitter<void>();
}

