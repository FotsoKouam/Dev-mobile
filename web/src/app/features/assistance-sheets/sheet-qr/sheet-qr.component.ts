import { Component, computed, input, output } from '@angular/core';
import qrcode from 'qrcode-generator';
import { AssistanceSheet } from '../../../core/api/models/assistance-sheet.model';
import { I18N_FR } from '../../../shared/i18n/fr';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';

@Component({
  selector: 'app-sheet-qr',
  standalone: true,
  imports: [ModalComponent],
  templateUrl: './sheet-qr.component.html',
  styleUrl: './sheet-qr.component.css',
})
export class SheetQrComponent {
  readonly sheet = input.required<AssistanceSheet>();
  readonly closed = output<void>();
  readonly i18n = I18N_FR.assistancePage.qr;
  readonly common = I18N_FR.common;

  readonly qr = computed(() => {
    const code = qrcode(0, 'Q');
    code.addData(this.sheet().qrContent);
    code.make();
    const size = code.getModuleCount();
    let path = '';
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        if (code.isDark(row, col)) path += `M${col + 2} ${row + 2}h1v1h-1z`;
      }
    }
    return { path, viewBox: `0 0 ${size + 4} ${size + 4}` };
  });

  print(): void {
    window.print();
  }
}
