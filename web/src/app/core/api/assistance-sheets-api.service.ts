import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../api.config';
import {
  AssistanceSheet,
  AssistanceSheetPage,
  AssistanceSheetStatus,
  QueryAssistanceSheetsParams,
  SaveAssistanceSheetDto,
} from './models/assistance-sheet.model';

@Injectable({
  providedIn: 'root',
})
export class AssistanceSheetsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_CONFIG).apiUrl.replace(/\/+$/, '')}/api/assistance-sheets`;

  getSheets(query: QueryAssistanceSheetsParams = {}): Observable<AssistanceSheetPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<AssistanceSheetPage>(this.baseUrl, { params });
  }

  createSheet(dto: SaveAssistanceSheetDto): Observable<AssistanceSheet> {
    return this.http.post<AssistanceSheet>(this.baseUrl, dto);
  }

  updateSheet(id: string, dto: SaveAssistanceSheetDto): Observable<AssistanceSheet> {
    return this.http.patch<AssistanceSheet>(`${this.baseUrl}/${id}`, dto);
  }

  updateStatus(id: string, status: AssistanceSheetStatus): Observable<AssistanceSheet> {
    return this.http.patch<AssistanceSheet>(`${this.baseUrl}/${id}`, { status });
  }
}
