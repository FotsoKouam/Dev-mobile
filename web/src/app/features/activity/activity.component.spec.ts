import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ActivityApiService } from '../../core/api/activity-api.service';
import { DocumentsApiService } from '../../core/api/documents-api.service';
import { SessionService } from '../../core/session.service';
import { ActivityComponent } from './activity.component';

const meta = { page: 1, limit: 10, total: 1 };
const failed = { id: 'd1', name: 'Affiche.png', status: 'error', errorMessage: 'Échec', spaceName: 'ISI', updatedAt: '2027-01-01T10:00:00Z' };

describe('Suivi', () => {
  let api: any;
  let documents: any;
  let fixture: ComponentFixture<ActivityComponent>;

  beforeEach(async () => {
    api = {
      getSummary: vi.fn().mockReturnValue(
        of({
          days: 14, questions: 6, answers: 6, unanswered: 1, activeUsers: 2, processing: 0, errors: 1,
          daily: [{ date: '2026-12-31', questions: 2 }, { date: '2027-01-01', questions: 4 }],
        }),
      ),
      getConversations: vi.fn().mockReturnValue(
        of({ data: [{ id: 'c1', user: { id: 'u1', name: 'Marie Nguema', email: 'm@x' }, questions: 6, unanswered: 1, createdAt: '2027-01-01', updatedAt: '2027-01-01' }], meta }),
      ),
      getProcessing: vi.fn().mockReturnValue(of({ data: [failed], meta })),
    };
    documents = { reprocessDocument: vi.fn().mockReturnValue(of({})) };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivityApiService, useValue: api },
        { provide: DocumentsApiService, useValue: documents },
      ],
    });
    vi.spyOn(TestBed.inject(SessionService), 'hasPermission').mockReturnValue(true);
    fixture = TestBed.createComponent(ActivityComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('affiche les conversations et la hauteur des barres selon le jour le plus chargé', () => {
    expect(fixture.nativeElement.textContent).toContain('Marie Nguema');
    const bars = [...fixture.nativeElement.querySelectorAll('.bar')] as HTMLElement[];
    expect(bars.map((bar) => bar.style.height)).toEqual(['50%', '100%']);
  });

  it('relance un document en erreur depuis l’onglet Traitements', () => {
    fixture.componentInstance.selectTab('processing');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Échec');
    fixture.nativeElement.querySelector('tbody .link').click();
    expect(documents.reprocessDocument).toHaveBeenCalledWith('d1');
    expect(api.getSummary).toHaveBeenCalledTimes(2);
  });

  it('change la période du graphique', () => {
    fixture.componentInstance.onDaysChange(30);
    expect(api.getSummary).toHaveBeenLastCalledWith(30);
  });
});
