import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ProfileComponent } from './profile.component';

describe('Profil', () => {
  it('affiche les informations, le rôle et les droits de l’utilisateur connecté', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/api/auth/me'))
      .flush({
        id: 'u1', email: 'jean@example.com', firstName: 'Jean', lastName: 'Mbarga', phone: null,
        authMethod: 'password', lastLoginAt: null, permissions: ['manage_users'],
        assignments: [{ id: 'a1', role: { id: 'r1', code: 'school_admin', name: 'Administrateur école' }, school: { id: 's1', name: 'Saint Jean' } }],
      });
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    for (const expected of ['jean@example.com', 'Non renseigné', 'Administrateur école', 'Saint Jean', 'Gestion des utilisateurs']) {
      expect(text).toContain(expected);
    }
  });
});
