import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { School } from '../../../core/api/models/school.model';
import { SchoolsApiService } from '../../../core/api/schools-api.service';
import { I18N_FR } from '../../../shared/i18n/fr';
import { ToastService } from '../../../shared/ui/toast/toast.service';

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

@Component({
  selector: 'app-school-settings',
  standalone: true,
  imports: [],
  templateUrl: './school-settings.component.html',
  styleUrl: './school-settings.component.css',
})
export class SchoolSettingsComponent {
  readonly school = input.required<School>();
  readonly canManage = input(false);
  readonly saved = output<School>();
  readonly statusRequested = output<boolean>();
  private readonly api = inject(SchoolsApiService);
  private readonly toast = inject(ToastService);
  readonly i18n = I18N_FR.schools.detail.settingsTab;
  readonly saving = signal(false);
  readonly language = linkedSignal(() => this.school().mainLanguage ?? 'fr');
  readonly domain = linkedSignal(() => this.school().googleWorkspaceDomain ?? '');
  readonly cleanDomain = computed(() => this.domain().trim().toLowerCase().replace(/^@/, ''));
  readonly domainInvalid = computed(() => !!this.cleanDomain() && !DOMAIN.test(this.cleanDomain()));
  readonly changed = computed(
    () =>
      this.language() !== (this.school().mainLanguage ?? 'fr') ||
      this.cleanDomain() !== (this.school().googleWorkspaceDomain ?? ''),
  );

  save(): void {
    this.saving.set(true);
    const settings = { mainLanguage: this.language(), googleWorkspaceDomain: this.cleanDomain() || null };
    this.api.updateSchool(this.school().id, settings).subscribe({
      next: (school) => {
        this.saving.set(false);
        this.toast.success(this.i18n.saved);
        this.saved.emit(school);
      },
      error: () => {
        this.saving.set(false);
        this.toast.error(this.i18n.failed);
      },
    });
  }
}
