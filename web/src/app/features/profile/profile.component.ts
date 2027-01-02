import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService, UserProfile } from '../../core/auth.service';
import { I18N_FR } from '../../shared/i18n/fr';
import { AdminLayoutComponent } from '../../shared/layout/admin-layout.component';
import { ErrorBannerComponent } from '../../shared/ui/error-banner/error-banner.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [DatePipe, AdminLayoutComponent, ErrorBannerComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent implements OnInit {
  private readonly auth = inject(AuthService);

  readonly i18n = I18N_FR.profilePage;
  readonly common = I18N_FR.common;
  readonly permissionLabels: Record<string, string> = I18N_FR.permissions;
  readonly profile = signal<UserProfile | null>(null);
  readonly error = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set(false);
    this.auth.getProfile().subscribe({
      next: (profile) => this.profile.set(profile),
      error: () => this.error.set(true),
    });
  }
}
