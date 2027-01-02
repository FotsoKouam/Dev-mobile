import { Space } from '../../core/api/models/space.model';
import { UserRole } from '../../core/api/models/user.model';
import { I18N_FR } from '../i18n/fr';

export function spaceTarget({ scope, scopeProgram, scopeRoleCode }: Space): string {
  const labels = I18N_FR.spaceAccess.targets;
  if (scope === 'program' && scopeProgram) return `${labels.program} ${scopeProgram.name}`;
  if (scope === 'role' && scopeRoleCode) return I18N_FR.roles[scopeRoleCode as UserRole] ?? scopeRoleCode;
  return labels[scope];
}
