import {
  Component,
  Input,
  Output,
  EventEmitter,
  HostListener,
  ElementRef,
  ViewChild,
  AfterViewInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.css',
})
export class ModalComponent implements AfterViewInit {
  @Input() isOpen = false;
  @Input() title = '';

  @Output() closeModal = new EventEmitter<void>();

  @ViewChild('modalContainer') modalContainer?: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    if (this.isOpen) {
      this.modalContainer?.nativeElement.focus();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) {
      this.close();
    }
  }

  onBackdropClick(): void {
    this.close();
  }

  close(): void {
    this.closeModal.emit();
  }
}

