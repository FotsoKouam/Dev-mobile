import type { UserRole } from './user.model';

export type AssignmentEventAction = 'created' | 'updated' | 'deactivated' | 'reactivated';

export interface AssignmentEvent {
  id: string;
  assignmentId: string;
  action: AssignmentEventAction;
  roleCode: UserRole;
  roleName: string;
  schoolName: string | null;
  programName: string | null;
  actorName: string | null;
  createdAt: string;
}
