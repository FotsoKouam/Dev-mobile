import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

export type TimelineTone = 'info' | 'success' | 'danger';

export interface TimelineEntry {
  id: string;
  date: string;
  title: string;
  detail?: string;
  tone: TimelineTone;
}

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.css',
})
export class TimelineComponent {
  readonly entries = input.required<TimelineEntry[]>();
}
