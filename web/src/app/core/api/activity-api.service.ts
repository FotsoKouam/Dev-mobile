import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../api.config';
import { toHttpParams } from './http-params';
import {
  ActivityPage,
  ActivitySummary,
  ConversationActivity,
  ProcessingDocument,
} from './models/activity.model';

@Injectable({ providedIn: 'root' })
export class ActivityApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_CONFIG).apiUrl}/api/activity`;

  getSummary(days: number): Observable<ActivitySummary> {
    return this.http.get<ActivitySummary>(`${this.baseUrl}/summary`, { params: toHttpParams({ days }) });
  }

  getConversations(query: { page: number; limit: number; search?: string }): Observable<ActivityPage<ConversationActivity>> {
    return this.http.get<ActivityPage<ConversationActivity>>(`${this.baseUrl}/conversations`, {
      params: toHttpParams(query),
    });
  }

  getProcessing(query: { page: number; limit: number; status?: string }): Observable<ActivityPage<ProcessingDocument>> {
    return this.http.get<ActivityPage<ProcessingDocument>>(`${this.baseUrl}/processing`, {
      params: toHttpParams(query),
    });
  }
}
