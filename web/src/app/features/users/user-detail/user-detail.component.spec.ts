import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AssignmentsApiService } from '../../../core/api/assignments-api.service';
import { AuditApiService } from '../../../core/api/audit-api.service';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { SessionService } from '../../../core/session.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserDetailComponent } from './user-detail.component';
import { User } from '../../../core/api/models/user.model';

describe('UserDetailComponent', () => {
  let component: UserDetailComponent;
  let fixture: ComponentFixture<UserDetailComponent>;

  const mockUser: User = {
    id: 'u1',
    email: 'paul.essiane@campusia.cm',
    firstName: 'Paul',
    lastName: 'Essiane',
    phone: '+237 6 12 34 56 78',
    authMethod: 'google',
    status: 'active',
    lastLoginAt: '2026-09-10T10:28:00.000Z',
    assignments: [
      {
        id: 'a1',
        role: { id: 'r1', code: 'staff', name: 'Personnel' },
        school: { id: 's1', name: 'Institut Saint Jean' },
        program: { id: 'p1', name: 'ISI' },
        status: 'active',
      },
    ],
    createdAt: '2026-06-05T14:20:00.000Z',
    updatedAt: '2026-06-05T14:20:00.000Z',
  };

  const getAccessibleSpaces = vi.fn(() =>
    of([{ id: 'e1', name: 'Cours ISI', scope: 'program', scopeProgram: { id: 'p1', name: 'ISI' }, school: { id: 's1', name: 'ISJ' } }]),
  );
  const getHistory = vi.fn(() =>
    of([{ id: 'h1', action: 'created', roleCode: 'staff', schoolName: 'ISJ', programName: 'ISI', actorName: 'Anne Tchinda', createdAt: '2026-06-05T14:20:00.000Z' }]),
  );
  const getAuditLogs = vi.fn(() => of({ data: [{ id: 'l1', action: 'login_success', ipAddress: null, createdAt: '2026-09-10T10:28:00.000Z' }] }));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserDetailComponent],
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { hasPermission: () => true } },
        { provide: SpacesApiService, useValue: { getAccessibleSpaces } },
        { provide: AssignmentsApiService, useValue: { getHistory } },
        { provide: AuditApiService, useValue: { getAuditLogs } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserDetailComponent);
    component = fixture.componentInstance;
    component.user = mockUser;
    component.isOpen = true;
    component.activeTab = 'informations';
    component.canManageUsers = true;
    component.ngOnChanges({
      user: {
        currentValue: mockUser,
        previousValue: null,
        firstChange: true,
        isFirstChange: () => true,
      },
    });
    fixture.detectChanges();
  });

  it('devrait afficher les informations personnelles de l utilisateur', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Essiane');
    expect(el.textContent).toContain('Paul');
    expect(el.textContent).toContain('paul.essiane@campusia.cm');
  });

  it('devrait basculer entre les 4 onglets', () => {
    const spy = vi.spyOn(component.tabChange, 'emit');
    component.selectTab('roles');
    expect(component.activeTab).toBe('roles');
    expect(spy).toHaveBeenCalledWith('roles');

    component.selectTab('affectations');
    expect(component.activeTab).toBe('affectations');

    component.selectTab('historique');
    expect(component.activeTab).toBe('historique');
  });

  it('devrait afficher les affectations dans l onglet Affectations sans clic ni appel supplémentaire', () => {
    component.selectTab('affectations');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Institut Saint Jean');
    expect(el.textContent).toContain('ISI');
    expect(el.textContent).toContain('Personnel');
  });

  it('devrait afficher les espaces accessibles', async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    expect(getAccessibleSpaces).toHaveBeenCalledWith('u1');
    expect(fixture.nativeElement.textContent).toContain('Cours ISI');
  });

  it('devrait mêler connexions et affectations dans l historique, du plus récent au plus ancien', async () => {
    component.selectTab('historique');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('par Anne Tchinda');
    expect(text.indexOf('Connexion réussie')).toBeLessThan(text.indexOf('Affectation créée'));
  });
});

