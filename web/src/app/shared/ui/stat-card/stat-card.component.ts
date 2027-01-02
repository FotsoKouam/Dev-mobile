import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.css',
})
export class StatCardComponent {
  @Input({ required: true }) label!: string;
  @Input() value?: number | string | null;
  @Input() subtext?: string;
  @Input() trendText?: string;
  @Input() icon?: 'school' | 'program' | 'user' | 'space' | 'document';
  @Input() loading = false;

  get iconColorClass(): string {
    switch (this.icon) {
      case 'school': return 'icon-school';
      case 'program': return 'icon-program';
      case 'user': return 'icon-user';
      case 'space': return 'icon-space';
      case 'document': return 'icon-space';
      default: return 'icon-school';
    }
  }
}
