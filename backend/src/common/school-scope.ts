import { ForbiddenException } from '@nestjs/common';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

export function scopeUsersToSchool<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  userIdColumn: string,
  admin: AuthenticatedUser,
): SelectQueryBuilder<T> {
  if (admin.isPlatformAdmin) return qb;
  return qb.andWhere(
    `EXISTS (
      SELECT 1 FROM assignments scope
      WHERE scope.user_id = ${userIdColumn}
        AND scope.school_id = :scopedSchoolId
        AND scope.status = :scopedStatus
    )`,
    { scopedSchoolId: requireSchool(admin), scopedStatus: AssignmentStatus.ACTIVE },
  );
}

export function requireSchool(admin: AuthenticatedUser): string {
  if (!admin.schoolId) {
    throw new ForbiddenException('Périmètre d école non défini pour cet administrateur.');
  }
  return admin.schoolId;
}
