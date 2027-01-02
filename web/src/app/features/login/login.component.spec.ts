import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { LoginComponent } from './login.component';
import { AuthService } from '../../core/auth.service';
import { AuthSessionData } from '../../core/session.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceMock: {
    login: ReturnType<typeof vi.fn>;
    loginWithGoogle: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
    navigateByUrl: ReturnType<typeof vi.fn>;
  };

  const mockSessionData: AuthSessionData = {
    accessToken: 'test-token',
    refreshToken: 'test-refresh',
    user: {
      id: '1',
      email: 'admin@campusia.com',
      firstName: 'Admin',
      lastName: 'Fatso',
      status: 'active',
    },
    permissions: ['manage_users'],
  };

  beforeEach(async () => {
    authServiceMock = {
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
    };
    routerMock = {
      navigate: vi.fn(),
      navigateByUrl: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('devrait afficher les textes exacts de la maquette', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Connexion');
    expect(compiled.textContent).toContain('Accès institutionnel');
    expect(compiled.textContent).toContain('Mot de passe oublié ?');
    expect(compiled.textContent).toContain('Se connecter');
    expect(compiled.textContent).toContain('Protocole sécurisé TLS 1.3');
    expect(compiled.textContent).toContain('Système académique connecté');
    expect(compiled.textContent).toContain('© 2026 CampusIA Technologies');

    const identifierInput = compiled.querySelector('input[name="identifier"]') as HTMLInputElement;
    const passwordInput = compiled.querySelector('input[name="password"]') as HTMLInputElement;

    expect(identifierInput.placeholder).toBe('Identifiant académique ou email');
    expect(passwordInput.placeholder).toBe('Mot de passe');
  });

  it('devrait valider les champs obligatoires et l email mal formé', () => {
    component.identifier = '';
    component.password = '';
    component.onSubmit();
    fixture.detectChanges();

    expect(component.identifierError()).toBe('Saisissez votre identifiant ou votre email.');
    expect(component.passwordError()).toBe('Saisissez votre mot de passe.');
    expect(authServiceMock.login).not.toHaveBeenCalled();

    // Email mal formé
    component.identifier = 'invalid-email@';
    component.password = 'password123';
    component.onSubmit();
    fixture.detectChanges();

    expect(component.identifierError()).toBe('Adresse email invalide.');
    expect(component.passwordError()).toBeNull();
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });

  it('devrait désactiver le bouton pendant l envoi et afficher "Connexion en cours…"', () => {
    authServiceMock.login.mockReturnValue(of(mockSessionData));

    component.identifier = 'admin@example.com';
    component.password = 'validpassword';

    component.isLoading.set(true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector('.submit-btn') as HTMLButtonElement;

    expect(submitBtn.disabled).toBe(true);
    expect(submitBtn.textContent?.trim()).toBe('Connexion en cours…');
  });

  it('devrait rediriger vers /schools après une connexion 200 réussie', () => {
    authServiceMock.login.mockReturnValue(of(mockSessionData));

    component.identifier = 'admin.fatso@example.com';
    component.password = 'mysecretpwd';

    component.onSubmit();

    expect(authServiceMock.login).toHaveBeenCalledWith({
      email: 'admin.fatso@example.com',
      password: 'mysecretpwd',
    });
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/schools');
  });

  it('devrait afficher "Identifiant ou mot de passe incorrect." sur 401 et effacer le mot de passe', () => {
    authServiceMock.login.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'Identifiant ou mot de passe incorrect.' },
          }),
      ),
    );

    component.identifier = 'admin@example.com';
    component.password = 'wrongpwd';

    component.onSubmit();
    fixture.detectChanges();

    expect(component.globalError()).toBe('Identifiant ou mot de passe incorrect.');
    expect(component.password).toBe('');
    expect(component.identifier).toBe('admin@example.com');
  });

  it('devrait afficher "Trop de tentatives. Réessayez dans quelques minutes." sur 429', () => {
    authServiceMock.login.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { message: 'Too many requests' },
          }),
      ),
    );

    component.identifier = 'admin@example.com';
    component.password = 'wrongpwd';

    component.onSubmit();
    fixture.detectChanges();

    expect(component.globalError()).toBe(
      'Trop de tentatives. Réessayez dans quelques minutes.',
    );
    expect(component.password).toBe('');
  });

  it('devrait afficher l accès institutionnel et aider quand le mot de passe est oublié', () => {
    component.onTabClick('institutional');
    fixture.detectChanges();
    expect(component.activeTab()).toBe('institutional');
    expect(fixture.nativeElement.querySelector('#identifier-input')).toBeNull();

    const event = new MouseEvent('click');
    const preventSpy = vi.spyOn(event, 'preventDefault');
    component.onForgotPasswordClick(event);

    expect(preventSpy).toHaveBeenCalled();
    expect(component.forgotPasswordTooltip()).toBe(true);
  });

  describe('Connexion Google', () => {
    it('affiche le bouton et le séparateur quand le script Google est chargé', () => {
      component.isGoogleScriptLoaded.set(true);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.separator-row')).toBeTruthy();
      expect(compiled.querySelector('.google-login-container')).toBeTruthy();
      expect(compiled.textContent).toContain('Se connecter avec Google');
    });

    it('n affiche pas le conteneur Google si le script n a pas pu être chargé', () => {
      component.isGoogleScriptLoaded.set(false);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.google-login-container')).toBeNull();
      expect(compiled.querySelector('.separator-row')).toBeNull();
    });

    it('gère avec succès la connexion Google et redirige vers /schools', () => {
      authServiceMock.loginWithGoogle.mockReturnValue(of(mockSessionData));

      component.handleGoogleCredential('valid-google-id-token');

      expect(authServiceMock.loginWithGoogle).toHaveBeenCalledWith('valid-google-id-token');
      expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/schools');
      expect(component.isLoading()).toBe(false);
      expect(component.globalError()).toBeNull();
    });

    it('affiche "Ce compte Google n\'est pas autorisé à accéder au portail." sur erreur 401', () => {
      authServiceMock.loginWithGoogle.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 401,
              error: { message: 'Authentication failed' },
            }),
        ),
      );

      component.handleGoogleCredential('unauthorized-token');
      fixture.detectChanges();

      expect(component.globalError()).toBe(
        "Ce compte Google n'est pas autorisé à accéder au portail.",
      );
      expect(component.isLoading()).toBe(false);
    });

    it('affiche "Votre compte est désactivé. Contactez l\'administrateur." sur erreur 403', () => {
      authServiceMock.loginWithGoogle.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 403,
              error: { message: 'Account deactivated' },
            }),
        ),
      );

      component.handleGoogleCredential('deactivated-token');
      fixture.detectChanges();

      expect(component.globalError()).toBe(
        "Votre compte est désactivé. Contactez l'administrateur.",
      );
      expect(component.isLoading()).toBe(false);
    });

    it('affiche "Connexion Google indisponible, réessayez plus tard." sur erreur 503 ou réseau', () => {
      authServiceMock.loginWithGoogle.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 503,
              error: { message: 'Service Unavailable' },
            }),
        ),
      );

      component.handleGoogleCredential('service-unavailable-token');
      fixture.detectChanges();

      expect(component.globalError()).toBe(
        'Connexion Google indisponible, réessayez plus tard.',
      );
      expect(component.isLoading()).toBe(false);
    });

    it('désactive le bouton Google pendant l état de chargement', () => {
      component.isGoogleScriptLoaded.set(true);
      component.isLoading.set(true);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const customGoogleBtn = compiled.querySelector('.google-custom-btn') as HTMLButtonElement | null;
      if (customGoogleBtn) {
        expect(customGoogleBtn.disabled).toBe(true);
      }
      const slot = compiled.querySelector('.google-btn-slot');
      expect(slot?.classList.contains('is-loading')).toBe(true);
    });
  });
});

