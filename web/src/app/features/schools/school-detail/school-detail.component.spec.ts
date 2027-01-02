import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { SchoolDetailComponent } from './school-detail.component';
import { SchoolsApiService } from '../../../core/api/schools-api.service';
import { UsersApiService } from '../../../core/api/users-api.service';
import { SpacesApiService } from '../../../core/api/spaces-api.service';
import { SessionService } from '../../../core/session.service';
import { API_CONFIG } from '../../../core/api.config';
import { School } from '../../../core/api/models/school.model';
import { Space } from '../../../core/api/models/space.model';

describe('SchoolDetailComponent', () => {
  let component: SchoolDetailComponent;
  let fixture: ComponentFixture<SchoolDetailComponent>;
  let api: SchoolsApiService;
  let spacesApi: SpacesApiService;

  const mockSchool: School = {
    id: 's1',
    name: 'Institut Saint Jean',
    type: 'private',
    city: 'Yaoundé',
    status: 'active',
    programsCount: 3,
    usersCount: 0,
    spacesCount: 0,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchoolDetailComponent],
      providers: [
        SchoolsApiService,
        SpacesApiService,
        SessionService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: 'https://test.api' } },
      ],
    }).compileComponents();

    api = TestBed.inject(SchoolsApiService);
    spacesApi = TestBed.inject(SpacesApiService);
    fixture = TestBed.createComponent(SchoolDetailComponent);
    component = fixture.componentInstance;
    component.school = mockSchool;
    component.isOpen = true;
    component.activeTab = 'info';
    component.canManageSchools = true;
    component.canManagePrograms = true;
    fixture.detectChanges();
  });

  it('devrait afficher la liste des filières après la réponse sans interaction utilisateur', () => {
    const mockPrograms = {
      data: [
        { id: 'p1', schoolId: 's1', name: 'ISI', status: 'active' as const, usersCount: 62, spacesCount: 4, createdAt: '2026-01-01', updatedAt: '2026-01-01' },
        { id: 'p2', schoolId: 's1', name: 'SRT', status: 'active' as const, usersCount: 42, spacesCount: 3, createdAt: '2026-01-01', updatedAt: '2026-01-01' },
        { id: 'p3', schoolId: 's1', name: 'Gestion', status: 'active' as const, usersCount: 16, spacesCount: 2, createdAt: '2026-01-01', updatedAt: '2026-01-01' },
      ],
      meta: { page: 1, limit: 50, total: 3 },
    };
    vi.spyOn(api, 'getPrograms').mockReturnValue(of(mockPrograms));

    component.selectTab('programs');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('ISI');
    expect(el.textContent).toContain('SRT');
    expect(el.textContent).toContain('Gestion');
    expect(el.textContent).not.toContain('Chargement des filières…');
  });

  it('devrait basculer entre les onglets', () => {
    const tabSpy = vi.spyOn(component.tabChange, 'emit');
    component.selectTab('programs');

    expect(component.activeTab).toBe('programs');
    expect(tabSpy).toHaveBeenCalledWith('programs');
  });

  it('devrait afficher les utilisateurs de l école', async () => {
    const user = {
      id: 'u5',
      firstName: 'Marie',
      lastName: 'Nguema',
      email: 'marie@example.com',
      status: 'active',
      assignments: [{ id: 'a1', role: { id: 'r1', code: 'student', name: 'Étudiant' }, school: { id: 's1', name: 'ISJ' }, program: { id: 'p1', name: 'ISI' }, status: 'active' }],
    };
    const getUsers = vi
      .spyOn(TestBed.inject(UsersApiService), 'getUsers')
      .mockReturnValue(of({ data: [user], meta: { page: 1, limit: 20, total: 1 } } as any));

    fixture.componentRef.setInput('activeTab', 'users');
    fixture.detectChanges();
    await vi.waitFor(() => expect(getUsers).toHaveBeenCalled());
    fixture.detectChanges();

    expect(getUsers.mock.calls[0][0]).toMatchObject({ schoolId: 's1', page: 1 });
    expect(fixture.nativeElement.textContent).toContain('Marie Nguema');
    expect(fixture.nativeElement.textContent).toContain('1 utilisateur dans cette école');
  });

  it('devrait enregistrer les paramètres de l école', () => {
    const updated = { ...mockSchool, googleWorkspaceDomain: 'saintjean.cm' };
    const updateSchool = vi.spyOn(api, 'updateSchool').mockReturnValue(of(updated));
    const saved = vi.spyOn(component.schoolSaved, 'emit');
    fixture.componentRef.setInput('activeTab', 'settings');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#school-domain') as HTMLInputElement;
    const button = fixture.nativeElement.querySelector('#save-settings') as HTMLButtonElement;
    const write = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    write('saintjean');
    expect(button.disabled).toBe(true);
    write('@SaintJean.cm');
    button.click();

    expect(updateSchool).toHaveBeenCalledWith('s1', { mainLanguage: 'fr', googleWorkspaceDomain: 'saintjean.cm' });
    expect(saved).toHaveBeenCalledWith(updated);
  });

  it('devrait charger les espaces sans clic quand l onglet Espaces est sélectionné', async () => {
    const mockSpacesPage = {
      data: [
        {
          id: 'sp-1',
          name: 'Algorithmique & Structures de données',
          description: 'Support cours',
          scope: 'program' as const,
          scopeProgramId: 'p1',
          scopeRoleCode: null,
          school: { id: 's1', name: 'Institut Saint Jean' },
          documentsCount: 4,
          scopeProgram: { id: 'p1', name: 'ISI' },
          status: 'active' as const,
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
        },
      ],
      meta: { page: 1, limit: 50, total: 1 },
    };
    vi.spyOn(spacesApi, 'getSpaces').mockReturnValue(of(mockSpacesPage as any));

    fixture.componentRef.setInput('activeTab', 'spaces');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Algorithmique & Structures de données');
    expect(el.textContent).toContain('la filière ISI');
    expect(el.textContent).toContain('4 documents');
  });

  it('devrait afficher l état vide si aucun espace n est trouvé pour l école', async () => {
    vi.spyOn(spacesApi, 'getSpaces').mockReturnValue(of({ data: [], meta: { page: 1, limit: 50, total: 0 } } as any));

    fixture.componentRef.setInput('activeTab', 'spaces');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Aucun espace pour cette école.');
  });

  it('devrait demander confirmation avant de désactiver l école', () => {
    const event = { target: { checked: false } } as unknown as Event;
    component.onStatusToggleChange(event);

    expect(component.showDeactivateConfirm()).toBe(true);

    const statusSpy = vi.spyOn(component.statusChange, 'emit');
    component.confirmDeactivate();

    expect(statusSpy).toHaveBeenCalledWith({ id: 's1', status: 'inactive' });
  });
});

