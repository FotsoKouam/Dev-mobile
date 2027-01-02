import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { AssignmentEventAction } from '../enums/assignment-event-action.enum.js';

export class QueryAssignmentEventsDto {
  @ApiPropertyOptional({ description: 'Affectation suivie' })
  @IsOptional()
  @IsUUID()
  assignmentId?: string;

  @ApiPropertyOptional({ description: 'Utilisateur affecté' })
  @IsOptional()
  @IsUUID()
  userId?: string;
}

export class AssignmentEventDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  assignmentId: string;

  @ApiProperty({ enum: AssignmentEventAction })
  action: AssignmentEventAction;

  @ApiProperty()
  roleCode: string;

  @ApiProperty()
  roleName: string;

  @ApiProperty({ nullable: true })
  schoolName: string | null;

  @ApiProperty({ nullable: true })
  programName: string | null;

  @ApiProperty({ nullable: true, description: 'Auteur du changement' })
  actorName: string | null;

  @ApiProperty()
  createdAt: string;
}
