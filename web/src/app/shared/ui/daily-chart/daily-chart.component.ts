import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { DailyQuestions } from '../../../core/api/models/activity.model';
import { I18N_FR } from '../../i18n/fr';

@Component({
  selector: 'app-daily-chart',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './daily-chart.component.html',
  styleUrl: './daily-chart.component.css',
})
export class DailyChartComponent {
  readonly days = input.required<DailyQuestions[]>();
  readonly tooltip = I18N_FR.activityPage.chartTooltip;
  readonly bars = computed(() => {
    const highest = Math.max(1, ...this.days().map((day) => day.questions));
    return this.days().map((day) => ({ ...day, height: (day.questions / highest) * 100 }));
  });
}
