import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, map, of } from 'rxjs';
import { AssignmentsApiService } from '../../../core/api/assignments-api.service';
import { AuditApiService } from '../../../core/api/audit-api.service';
import { AuditLogItem } from '../../../core/api/models/audit.model';
import { AssignmentEvent } from '../../../core/api/models/history.model';
import { SessionService } from '../../../core/session.service';
import { I18N_FR } from '../../i18n/fr';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { LoadStateComponent } from '../load-state/load-state.component';
import { TimelineComponent, TimelineEntry, TimelineTone } from '../timeline/timeline.component';

const LOGIN_LIMIT = 50;
const PERIOD_MS = 365 * 24 * 60 * 60 * 1000;
const TONES: Record<AssignmentEvent['action'], TimelineTone> = {
  created: 'success',
  updated: 'info',
  deactivated: 'danger',
  reactivated: 'success',
};

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [EmptyStateComponent, LoadStateComponent, TimelineComponent],
  templateUrl: './history.component.html',
  styleUrl: './history.component.css',
})
export class HistoryComponent {
  readonly userId = input<string>();
  readonly assignmentId = input<string>();
  private readonly assignmentsApi = inject(AssignmentsApiService);
  private readonly auditApi = inject(AuditApiService);
  private readonly session = inject(SessionService);
  readonly i18n = I18N_FR.history;

  readonly history = rxResource({
    params: () => ({ userId: this.userId(), assignmentId: this.assignmentId() }),
    stream: ({ params }) =>
      forkJoin([this.assignmentEvents(params), this.logins(params.userId)]).pipe(
        map((lists) => lists.flat().sort((a, b) => b.date.localeCompare(a.date))),
      ),
  });
  readonly entries = computed(() => (this.history.hasValue() ? this.history.value() : []));

  private assignmentEvents(query: { userId?: string; assignmentId?: string }) {
    if (!this.session.hasPermission('manage_assignments')) return of([]);
    return this.assignmentsApi.getHistory(query).pipe(map((events) => events.map((event) => this.fromAssignment(event))));
  }

  private logins(userId?: string) {
    if (!userId || !this.session.hasPermission('view_audit_log')) return of([]);
    const from = new Date(Date.now() - PERIOD_MS).toISOString();
    return this.auditApi
      .getAuditLogs({ userId, from, limit: LOGIN_LIMIT })
      .pipe(map(({ data }) => data.map((log) => this.fromLogin(log))));
  }

  private fromAssignment({ id, createdAt, action, roleCode, roleName, schoolName, programName, actorName }: AssignmentEvent): TimelineEntry {
    const role = I18N_FR.roles[roleCode] ?? roleName;
    return {
      id: `${action}-${id}`,
      date: createdAt,
      title: this.i18n.assignment[action],
      detail: [role, schoolName, programName, actorName && this.i18n.by(actorName)].filter(Boolean).join(' · '),
      tone: TONES[action],
    };
  }

  private fromLogin({ id, createdAt, action, ipAddress }: AuditLogItem): TimelineEntry {
    return {
      id,
      date: createdAt,
      title: (this.i18n.actions as Record<string, string>)[action] ?? action,
      detail: ipAddress ? this.i18n.address(ipAddress) : undefined,
      tone: action === 'login_failure' ? 'danger' : 'info',
    };
  }
}
