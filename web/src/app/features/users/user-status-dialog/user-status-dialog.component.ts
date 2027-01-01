import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { User } from '../../../core/api/models/user.model';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-user-status-dialog',
  standalone: true,
  imports: [CommonModule, ModalComponent],
  templateUrl: './user-status-dialog.component.html',
  styleUrl: './user-status-dialog.component.css',
})
export class UserStatusDialogComponent {
  @Input() isOpen = false;
  @Input() user: User | null = null;
  @Input() loading = false;

  @Output() confirmAction = new EventEmitter<{ id: string; status: 'active' | 'suspended' }>();
  @Output() cancelAction = new EventEmitter<void>();

  readonly i18n = I18N_FR;

  get isSuspend(): boolean {
    return this.user?.status === 'active';
  }

  confirm(): void {
    if (!this.user) return;
    const newStatus = this.isSuspend ? 'suspended' : 'active';
    this.confirmAction.emit({ id: this.user.id, status: newStatus });
  }

  cancel(): void {
    this.cancelAction.emit();
  }
}

