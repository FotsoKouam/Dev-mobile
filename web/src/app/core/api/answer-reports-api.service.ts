import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../api.config';
import { Page } from './models/school.model';

export type ReportReason = 'wrong' | 'outdated' | 'unsupported' | 'other';

export interface AnswerReportItem {
  id: string;
  reason: ReportReason;
  comment: string | null;
  createdAt: string;
  reporter: { id: string; name: string; email: string };
  question: string | null;
  answer: string | null;
  citations: { documentName: string; spaceName: string; pageNumber: number }[];
}

@Injectable({ providedIn: 'root' })
export class AnswerReportsApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);

  getReports(page = 1, limit = 10, reason = ''): Observable<Page<AnswerReportItem>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (reason) {
      params = params.set('reason', reason);
    }
    return this.http.get<Page<AnswerReportItem>>(`${this.config.apiUrl}/api/answer-reports`, { params });
  }
}
