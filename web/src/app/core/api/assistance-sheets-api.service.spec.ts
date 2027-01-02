import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_CONFIG } from '../api.config';
import { AssistanceSheetsApiService } from './assistance-sheets-api.service';

describe('AssistanceSheetsApiService', () => {
  let service: AssistanceSheetsApiService;
  let http: HttpTestingController;
  const url = 'https://api.test/api/assistance-sheets';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: 'https://api.test/' } },
      ],
    });
    service = TestBed.inject(AssistanceSheetsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('n’envoie que les filtres remplis', () => {
    service.getSheets({ page: 2, limit: 10, search: undefined, status: 'active' }).subscribe();
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.toString()).toBe('page=2&limit=10&status=active');
    req.flush({ data: [], meta: { page: 2, limit: 10, total: 0 } });
  });

  it('change le statut avec PATCH', () => {
    service.updateStatus('s1', 'inactive').subscribe();
    const req = http.expectOne(`${url}/s1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'inactive' });
    req.flush({});
  });
});
