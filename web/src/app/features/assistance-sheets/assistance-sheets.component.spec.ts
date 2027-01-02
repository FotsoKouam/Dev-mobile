import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AssistanceSheetsApiService } from '../../core/api/assistance-sheets-api.service';
import { DocumentsApiService } from '../../core/api/documents-api.service';
import { AssistanceSheet } from '../../core/api/models/assistance-sheet.model';
import { SpacesApiService } from '../../core/api/spaces-api.service';
import { I18N_FR } from '../../shared/i18n/fr';
import { AssistanceSheetsComponent } from './assistance-sheets.component';
import { SheetFormComponent } from './sheet-form/sheet-form.component';

const TEXT = I18N_FR.assistancePage;
const step = { title: 'Brancher', instruction: 'Câble', warning: null, documentId: null, pageNumber: null, excerpt: null };
const sheet: AssistanceSheet = {
  id: 's1',
  code: 'PROJ-A12',
  qrContent: 'CAMPUSIA-AR:PROJ-A12',
  name: 'Vidéoprojecteur',
  location: 'Salle A12',
  description: null,
  space: { id: 'e1', name: 'ISI' },
  school: { id: 'sc1', name: 'Saint Jean' },
  steps: [step],
  status: 'active',
  createdAt: '2027-01-01T00:00:00Z',
  updatedAt: '2027-01-01T00:00:00Z',
};

describe('Fiches d’assistance AR', () => {
  let api: any;
  let documentsApi: any;

  beforeEach(() => {
    api = {
      getSheets: vi.fn().mockReturnValue(of({ data: [sheet], meta: { page: 1, limit: 10, total: 1 } })),
      createSheet: vi.fn().mockReturnValue(of(sheet)),
      updateSheet: vi.fn().mockReturnValue(of(sheet)),
      updateStatus: vi.fn().mockReturnValue(of(sheet)),
    };
    documentsApi = { getDocuments: vi.fn().mockReturnValue(of({ data: [{ id: 'd1', name: 'Guide.pdf' }], meta: {} })) };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AssistanceSheetsApiService, useValue: api },
        { provide: DocumentsApiService, useValue: documentsApi },
        {
          provide: SpacesApiService,
          useValue: { getSpaces: () => of({ data: [{ id: 'e1', name: 'ISI', school: { name: 'Saint Jean' } }], meta: {} }) },
        },
      ],
    });
  });

  describe('liste', () => {
    let fixture: ComponentFixture<AssistanceSheetsComponent>;
    beforeEach(async () => {
      fixture = TestBed.createComponent(AssistanceSheetsComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    });

    it('affiche les fiches et filtre par statut', () => {
      expect(fixture.nativeElement.textContent).toContain('Vidéoprojecteur');
      fixture.componentInstance.onStatusChange('inactive');
      expect(api.getSheets).toHaveBeenLastCalledWith({ page: 1, limit: 10, search: undefined, status: 'inactive' });
    });

    it('désactive une fiche active', () => {
      fixture.componentInstance.toggleStatus(sheet);
      expect(api.updateStatus).toHaveBeenCalledWith('s1', 'inactive');
    });

    it('propose l’étiquette QR après une création, pas après une modification', () => {
      const page = fixture.componentInstance;
      page.openForm(sheet);
      page.onSaved(sheet);
      expect(page.qrSheet()).toBeNull();
      page.openForm(null);
      page.onSaved(sheet);
      fixture.detectChanges();
      const label = fixture.nativeElement.querySelector('#qr-label');
      expect(label.textContent).toContain('PROJ-A12');
      expect(label.querySelector('path').getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/);
    });
  });

  describe('formulaire', () => {
    const open = (value: AssistanceSheet | null) => {
      const fixture = TestBed.createComponent(SheetFormComponent);
      fixture.componentRef.setInput('sheet', value);
      fixture.detectChanges();
      return fixture.componentInstance;
    };

    it('refuse une fiche incomplète', () => {
      const form = open(null);
      form.submit();
      expect(form.errors()).toEqual({
        name: TEXT.form.errors.name,
        code: TEXT.form.errors.code,
        space: TEXT.form.errors.space,
        steps: TEXT.form.errors.steps,
      });
      expect(api.createSheet).not.toHaveBeenCalled();
    });

    it('met le code en majuscules et signale un code déjà pris', () => {
      api.createSheet.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
      const form = open(null);
      form.name = ' Routeur ';
      form.code = 'routeur-b03';
      form.onSpaceChange('e1');
      form.steps = [{ ...step }];
      form.submit();
      expect(api.createSheet).toHaveBeenCalledWith(expect.objectContaining({ code: 'ROUTEUR-B03', name: 'Routeur' }));
      expect(form.errors().code).toBe(TEXT.form.errors.codeUsed);
    });

    it('ne renvoie jamais le code à la modification', () => {
      const form = open(sheet);
      form.submit();
      expect(api.updateSheet.mock.calls[0][0]).toBe('s1');
      expect(api.updateSheet.mock.calls[0][1]).not.toHaveProperty('code');
    });

    it('retire les preuves quand l’espace change', () => {
      const form = open({ ...sheet, steps: [{ ...step, documentId: 'd1', pageNumber: 3, excerpt: 'x' }] });
      form.onSpaceChange('e2');
      expect(form.steps[0]).toMatchObject({ documentId: null, pageNumber: null, excerpt: null });
      expect(documentsApi.getDocuments).toHaveBeenLastCalledWith({ spaceId: 'e2', limit: 100 });
    });

    it('change l’ordre des étapes', () => {
      const form = open({ ...sheet, steps: [step, { ...step, title: 'Tester' }] });
      form.moveStep(1, -1);
      expect(form.steps.map((s) => s.title)).toEqual(['Tester', 'Brancher']);
      form.moveStep(0, -1);
      expect(form.steps[0].title).toBe('Tester');
    });
  });
});
