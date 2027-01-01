import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReportsComponent } from './reports.component';
import { API_CONFIG } from '../../core/api.config';

describe('ReportsComponent', () => {
  it('loads and shows the reported answers', () => {
    TestBed.configureTestingModule({
      imports: [ReportsComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: 'http://api' } },
      ],
    });
    const fixture = TestBed.createComponent(ReportsComponent);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController)
      .expectOne('http://api/api/answer-reports?page=1&limit=10')
      .flush({
        data: [
          {
            id: 'r1',
            reason: 'wrong',
            comment: null,
            createdAt: '2026-12-01T10:00:00Z',
            reporter: { id: 'u', name: 'Awa', email: 'awa@isj.cm' },
            question: 'Question test',
            answer: 'Reponse test',
            citations: [],
          },
        ],
        meta: { page: 1, limit: 10, total: 1 },
      });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Reponse test');
  });
});
