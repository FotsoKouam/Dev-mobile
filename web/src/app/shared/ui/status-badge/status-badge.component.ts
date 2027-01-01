import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18N_FR } from '../../i18n/fr';

export type BadgeStatus =
  | 'active'
  | 'inactive'
  | 'suspended'
  | 'invited'
  | 'pending'
  | 'ocr'
  | 'segmentation'
  | 'indexing'
  | 'available'
  | 'error';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.css',
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: BadgeStatus;

  get label(): string {
    switch (this.status) {
      case 'active':
        return I18N_FR.status.active;
      case 'inactive':
        return I18N_FR.status.inactive;
      case 'suspended':
        return I18N_FR.status.suspended;
      case 'invited':
        return I18N_FR.status.invited;
      case 'available':
        return I18N_FR.documentsPage.filters.statusAvailable;
      case 'pending':
        return I18N_FR.documentsPage.filters.statusPending;
      case 'ocr':
        return I18N_FR.documentsPage.filters.statusOcr;
      case 'segmentation':
        return I18N_FR.documentsPage.filters.statusSegmentation;
      case 'indexing':
        return I18N_FR.documentsPage.filters.statusIndexing;
      case 'error':
        return I18N_FR.documentsPage.filters.statusError;
      default:
        return this.status;
    }
  }
}


