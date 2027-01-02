import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { Role } from '../../../core/api/models/role.model';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-role-status-dialog',
  standalone: true,
  imports: [CommonModule, ModalComponent],
  templateUrl: './role-status-dialog.component.html',
  styleUrl: './role-status-dialog.component.css',
})
export class RoleStatusDialogComponent {
  @Input() isOpen = false;
  @Input() role: Role | null = null;
  @Input() loading = false;

  @Output() confirmAction = new EventEmitter<{ id: string; status: 'active' | 'inactive' }>();
  @Output() cancelAction = new EventEmitter<void>();

  readonly i18n = I18N_FR;

  get isDeactivate(): boolean {
    return this.role?.status === 'active';
  }

  confirm(): void {
    if (!this.role || this.role.isSystem) return;
    const newStatus = this.isDeactivate ? 'inactive' : 'active';
    this.confirmAction.emit({ id: this.role.id, status: newStatus });
  }

  cancel(): void {
    this.cancelAction.emit();
  }
}

