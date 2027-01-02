import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../api.config';
import { toHttpParams } from './http-params';
import {
  AnswerReport,
  AnswerReportPage,
  AnswerReportStatus,
  QueryAnswerReportsParams,
} from './models/answer-report.model';

@Injectable({ providedIn: 'root' })
export class AnswerReportsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_CONFIG).apiUrl}/api/answer-reports`;

  getReports(query: QueryAnswerReportsParams): Observable<AnswerReportPage> {
    return this.http.get<AnswerReportPage>(this.baseUrl, { params: toHttpParams(query) });
  }

  updateStatus(id: string, status: AnswerReportStatus): Observable<AnswerReport> {
    return this.http.patch<AnswerReport>(`${this.baseUrl}/${id}`, { status });
  }
}
