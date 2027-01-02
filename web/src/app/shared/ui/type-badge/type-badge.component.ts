import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18N_FR } from '../../i18n/fr';

@Component({
  selector: 'app-type-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './type-badge.component.html',
  styleUrl: './type-badge.component.css',
})
export class TypeBadgeComponent {
  @Input({ required: true }) type!: 'public' | 'private';

  get label(): string {
    return this.type === 'public' ? I18N_FR.type.public : I18N_FR.type.private;
  }
}

