import {
  Component,
  signal,
  inject,
  OnInit,
  AfterViewInit,
  ElementRef,
  ViewChild,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth.service';
import { environment } from '../../../environments/environment';

declare const google: any;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit, AfterViewInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);

  @ViewChild('googleBtnContainer') googleBtnContainer?: ElementRef<HTMLDivElement>;

  // Form fields
  identifier = '';
  password = '';

  // UI state
  showPassword = false;
  isLoading = signal(false);
  activeTab = signal<'login' | 'institutional'>('login');
  institutionalTooltip = signal(false);
  forgotPasswordTooltip = signal(false);

  // Google Sign-In state
  isGoogleScriptLoaded = signal(false);
  hasRenderedGoogleBtn = signal(false);
  readonly googleClientId = environment.googleClientId?.trim() || '';

  // Error messages
  identifierError = signal<string | null>(null);
  passwordError = signal<string | null>(null);
  globalError = signal<string | null>(null);

  isGoogleAvailable(): boolean {
    return this.isGoogleScriptLoaded();
  }

  ngOnInit(): void {
    this.initGoogleAuth();
  }

  ngAfterViewInit(): void {
    if (this.isGoogleScriptLoaded()) {
      this.renderGoogleButton();
    }
  }

  private initGoogleAuth(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (typeof google !== 'undefined' && google?.accounts?.id) {
      this.isGoogleScriptLoaded.set(true);
      this.configureGoogleAccounts();
      this.renderGoogleButton();
      return;
    }

    const existingScript = document.getElementById('google-jssdk');
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        this.ngZone.run(() => {
          this.isGoogleScriptLoaded.set(true);
          this.configureGoogleAccounts();
          this.renderGoogleButton();
        });
      });
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-jssdk';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      this.ngZone.run(() => {
        this.isGoogleScriptLoaded.set(true);
        this.configureGoogleAccounts();
        this.renderGoogleButton();
      });
    };
    script.onerror = () => {
      this.ngZone.run(() => {
        this.isGoogleScriptLoaded.set(false);
      });
    };
    document.head.appendChild(script);
  }

  private configureGoogleAccounts(): void {
    if (typeof google === 'undefined' || !google?.accounts?.id || !this.googleClientId) {
      return;
    }

    try {
      google.accounts.id.initialize({
        client_id: this.googleClientId,
        callback: (response: { credential?: string }) => {
          this.ngZone.run(() => {
            if (response?.credential) {
              this.handleGoogleCredential(response.credential);
            }
          });
        },
      });
    } catch {
      // Script présent mais non initialisable (ex: configuration mockée ou blocage tiers)
    }
  }

  private renderGoogleButton(): void {
    if (!this.googleBtnContainer?.nativeElement) {
      return;
    }

    if (typeof google === 'undefined' || !google?.accounts?.id || !this.googleClientId) {
      return;
    }

    try {
      google.accounts.id.renderButton(this.googleBtnContainer.nativeElement, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left',
        width: 320,
      });
      this.hasRenderedGoogleBtn.set(true);
    } catch {
      this.hasRenderedGoogleBtn.set(false);
    }
  }

  onGoogleCustomClick(): void {
    if (typeof google !== 'undefined' && google?.accounts?.id) {
      try {
        google.accounts.id.prompt();
      } catch {
        // En cas d'impossibilité d'afficher le prompt natif
      }
    }
  }

  handleGoogleCredential(idToken: string): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.globalError.set(null);

    this.authService.loginWithGoogle(idToken).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigateByUrl('/schools');
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        if (error instanceof HttpErrorResponse) {
          if (error.status === 401) {
            this.globalError.set("Ce compte Google n'est pas autorisé à accéder au portail.");
          } else if (error.status === 403) {
            this.globalError.set('Votre compte est désactivé. Contactez l\'administrateur.');
          } else if (error.status === 503 || error.status === 0) {
            this.globalError.set('Connexion Google indisponible, réessayez plus tard.');
          } else {
            this.globalError.set('Connexion Google indisponible, réessayez plus tard.');
          }
        } else {
          this.globalError.set('Connexion Google indisponible, réessayez plus tard.');
        }
      },
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onTabClick(tab: 'login' | 'institutional'): void {
    if (tab === 'institutional') {
      this.institutionalTooltip.set(true);
      setTimeout(() => this.institutionalTooltip.set(false), 2500);
      return;
    }
    this.activeTab.set('login');
  }

  onForgotPasswordClick(event: Event): void {
    event.preventDefault();
    this.forgotPasswordTooltip.set(true);
    setTimeout(() => this.forgotPasswordTooltip.set(false), 2500);
  }

  validate(): boolean {
    let isValid = true;
    this.identifierError.set(null);
    this.passwordError.set(null);
    this.globalError.set(null);

    const trimmedIdentifier = this.identifier.trim();

    if (!trimmedIdentifier) {
      this.identifierError.set('Saisissez votre identifiant ou votre email.');
      isValid = false;
    } else if (trimmedIdentifier.includes('@')) {
      // Basic email format check
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedIdentifier)) {
        this.identifierError.set('Adresse email invalide.');
        isValid = false;
      }
    }

    if (!this.password) {
      this.passwordError.set('Saisissez votre mot de passe.');
      isValid = false;
    }

    return isValid;
  }

  onSubmit(): void {
    if (!this.validate() || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.globalError.set(null);

    this.authService
      .login({
        email: this.identifier.trim(),
        password: this.password,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.router.navigateByUrl('/schools');
        },
        error: (error: unknown) => {
          this.isLoading.set(false);
          this.password = ''; // Effacer le mot de passe après échec

          if (error instanceof HttpErrorResponse) {
            if (error.status === 401) {
              this.globalError.set('Identifiant ou mot de passe incorrect.');
            } else if (error.status === 429) {
              this.globalError.set('Trop de tentatives. Réessayez dans quelques minutes.');
            } else {
              this.globalError.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
            }
          } else {
            this.globalError.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
          }
        },
      });
  }
}

