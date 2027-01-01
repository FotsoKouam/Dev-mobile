import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../api.config';
import { Page } from './models/school.model';

export interface ConversationActivityItem {
  id: string;
  user: { name: string; email: string };
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  questionCount: number;
  unansweredCount: number;
  failedCount: number;
}

export type ConversationActivityPage = Page<ConversationActivityItem> & {
  summary: { conversations: number; questions: number; unanswered: number; failed: number };
};

@Injectable({ providedIn: 'root' })
export class ConversationActivityApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);

  getActivity(page = 1, limit = 10, search = ''): Observable<ConversationActivityPage> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ConversationActivityPage>(`${this.config.apiUrl}/api/conversation-activity`, { params });
  }
}
