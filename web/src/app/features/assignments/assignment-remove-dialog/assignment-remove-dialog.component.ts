import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { Assignment } from '../../../core/api/models/assignment.model';
import { I18N_FR } from '../../../shared/i18n/fr';

@Component({
  selector: 'app-assignment-remove-dialog',
  standalone: true,
  imports: [CommonModule, ModalComponent],
  templateUrl: './assignment-remove-dialog.component.html',
  styleUrl: './assignment-remove-dialog.component.css',
})
export class AssignmentRemoveDialogComponent {
  @Input() isOpen = false;
  @Input() assignment: Assignment | null = null;
  @Input() loading = false;

  @Output() dialogCancel = new EventEmitter<void>();
  @Output() dialogConfirm = new EventEmitter<Assignment>();

  readonly i18n = I18N_FR;

  get roleDisplayName(): string {
    if (!this.assignment?.role) return '';
    return (
      (this.i18n.roles as Record<string, string>)[this.assignment.role.code] ||
      this.assignment.role.name
    );
  }

  cancel(): void {
    this.dialogCancel.emit();
  }

  confirm(): void {
    if (this.assignment) {
      this.dialogConfirm.emit(this.assignment);
    }
  }
}

