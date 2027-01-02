import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AnswerReportsApiService } from '../../core/api/answer-reports-api.service';
import { AnswerReport } from '../../core/api/models/answer-report.model';
import { AnswerReportsComponent } from './answer-reports.component';

const report: AnswerReport = {
  id: 'r1',
  messageId: 'm1',
  reason: 'outdated',
  comment: 'Ancien calendrier',
  status: 'open',
  user: { id: 'u1', name: 'Marie Nguema', email: 'marie@example.com' },
  question: 'Quand sont les examens ?',
  answer: 'En juin 2025 [1].',
  citations: [{ documentId: 'd1', documentName: 'Calendrier.pdf', spaceName: 'ISI', pageNumber: 4 }],
  createdAt: '2027-01-01T10:00:00Z',
};

describe('Signalements', () => {
  let api: any;
  let fixture: ComponentFixture<AnswerReportsComponent>;

  beforeEach(async () => {
    api = {
      getReports: vi.fn().mockReturnValue(of({ data: [report], meta: { page: 1, limit: 10, total: 1 } })),
      updateStatus: vi.fn().mockReturnValue(of(report)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AnswerReportsApiService, useValue: api },
      ],
    });
    fixture = TestBed.createComponent(AnswerReportsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('montre d’abord les signalements à traiter', () => {
    expect(api.getReports).toHaveBeenCalledWith(expect.objectContaining({ status: 'open', page: 1 }));
    expect(fixture.nativeElement.textContent).toContain('Quand sont les examens ?');
    expect(fixture.nativeElement.textContent).toContain('Information périmée');
  });

  it('garde les autres filtres quand l’un change', () => {
    fixture.componentInstance.onReasonChange('wrong');
    fixture.componentInstance.onStatusChange('resolved');
    expect(api.getReports).toHaveBeenLastCalledWith(expect.objectContaining({ reason: 'wrong', status: 'resolved' }));
  });

  it('affiche le détail puis marque le signalement comme traité', () => {
    fixture.componentInstance.selected.set(report);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail').textContent).toContain('Calendrier.pdf · page 4');
    fixture.componentInstance.toggleStatus(report);
    expect(api.updateStatus).toHaveBeenCalledWith('r1', 'resolved');
    expect(fixture.componentInstance.selected()).toBeNull();
  });

  it('propose de réessayer quand le chargement échoue', () => {
    api.getReports.mockReturnValue(throwError(() => new Error('réseau')));
    fixture.componentInstance.reload();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-error-banner')).toBeTruthy();
  });
});
