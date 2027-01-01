import { Component, Input, Output, EventEmitter, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageMeta } from '../../../core/api/models/school.model';

export interface ColumnDef<T = any> {
  key: string;
  header: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  cell?: (item: T) => any;
  template?: TemplateRef<any>;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.css',
})
export class DataTableComponent {
  @Input({ required: true }) columns: ColumnDef[] = [];
  @Input() data: any[] = [];
  @Input() meta?: PageMeta;
  @Input() loading = false;
  @Input() clickable = false;
  @Input() hasEmptyStateContent = false;
  @Input() trackBy: string = 'id';
  @Input() selectable = false;
  @Input() selectedItems: any[] = [];

  @Output() rowClick = new EventEmitter<any>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() selectionChange = new EventEmitter<any[]>();

  get isAllSelected(): boolean {
    if (!this.data || this.data.length === 0) return false;
    return this.data.every((item) => this.isSelected(item));
  }

  get isPartiallySelected(): boolean {
    if (!this.data || this.data.length === 0) return false;
    const selectedCount = this.data.filter((item) => this.isSelected(item)).length;
    return selectedCount > 0 && selectedCount < this.data.length;
  }

  isSelected(item: any): boolean {
    const id = this.trackByFn(item);
    return this.selectedItems.some((sel) => this.trackByFn(sel) === id);
  }

  toggleSelectItem(item: any, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const id = this.trackByFn(item);
    let updated: any[];
    if (checked) {
      updated = [...this.selectedItems, item];
    } else {
      updated = this.selectedItems.filter((sel) => this.trackByFn(sel) !== id);
    }
    this.selectedItems = updated;
    this.selectionChange.emit(updated);
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    let updated: any[];
    if (checked) {
      // Add all current data items not yet selected
      const existingIds = new Set(this.selectedItems.map((s) => this.trackByFn(s)));
      const newItems = this.data.filter((item) => !existingIds.has(this.trackByFn(item)));
      updated = [...this.selectedItems, ...newItems];
    } else {
      const dataIds = new Set(this.data.map((d) => this.trackByFn(d)));
      updated = this.selectedItems.filter((s) => !dataIds.has(this.trackByFn(s)));
    }
    this.selectedItems = updated;
    this.selectionChange.emit(updated);
  }

  trackByFn(item: any): any {
    return item ? item[this.trackBy] ?? item : item;
  }

  onRowClick(item: any): void {
    if (this.clickable) {
      this.rowClick.emit(item);
    }
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.meta?.page) {
      this.pageChange.emit(page);
    }
  }

  get totalPages(): number {
    if (!this.meta || this.meta.limit <= 0) return 1;
    return Math.ceil(this.meta.total / this.meta.limit) || 1;
  }

  get pagesList(): number[] {
    const list: number[] = [];
    const max = this.totalPages;
    for (let i = 1; i <= max; i++) {
      list.push(i);
    }
    return list;
  }

  get paginationSummary(): string {
    if (!this.meta) return '';
    const start = (this.meta.page - 1) * this.meta.limit + 1;
    const end = Math.min(this.meta.page * this.meta.limit, this.meta.total);
    return `Affichage de ${start} à ${end} sur ${this.meta.total}`;
  }
}

