import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Assignment } from './assignment.entity.js';
import { AssignmentEvent } from './assignment-event.entity.js';
import { AssignmentEventDto, QueryAssignmentEventsDto } from './dto/assignment-event.dto.js';
import { AssignmentResponseDto } from './dto/assignment-response.dto.js';
import { AssignmentEventAction } from './enums/assignment-event-action.enum.js';

@Injectable()
export class AssignmentHistoryService {
  constructor(
    @InjectRepository(AssignmentEvent)
    private readonly eventsRepository: Repository<AssignmentEvent>,
    @InjectRepository(Assignment)
    private readonly assignmentsRepository: Repository<Assignment>,
  ) {}

  async record(assignment: AssignmentResponseDto, action: AssignmentEventAction, actorId?: string): Promise<void> {
    await this.eventsRepository.insert({
      assignmentId: assignment.id,
      actorId: actorId ?? null,
      action,
      schoolName: assignment.school?.name ?? null,
      programName: assignment.program?.name ?? null,
    });
  }

  async find({ assignmentId, userId }: QueryAssignmentEventsDto): Promise<AssignmentEventDto[]> {
    if (!assignmentId && !userId) {
      throw new BadRequestException('assignmentId ou userId est obligatoire');
    }
    const assignments = await this.assignmentsRepository.find({
      where: { ...(assignmentId && { id: assignmentId }), ...(userId && { userId }) },
      relations: ['role', 'school', 'program'],
    });
    if (assignments.length === 0) return [];
    const events = await this.eventsRepository.find({
      where: { assignmentId: In(assignments.map(({ id }) => id)) },
      relations: ['actor'],
      order: { createdAt: 'ASC' },
    });
    return assignments
      .flatMap((assignment) => this.withCreation(assignment, events.filter((event) => event.assignmentId === assignment.id)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private withCreation(assignment: Assignment, events: AssignmentEvent[]): AssignmentEventDto[] {
    const role = { assignmentId: assignment.id, roleCode: assignment.role.code, roleName: assignment.role.name };
    const recorded = events.map(({ id, action, schoolName, programName, actor, createdAt }) => ({
      ...role,
      id,
      action,
      schoolName,
      programName,
      actorName: actor ? `${actor.firstName} ${actor.lastName}`.trim() : null,
      createdAt: createdAt.toISOString(),
    }));
    if (recorded[0]?.action === AssignmentEventAction.CREATED) return recorded;
    return [
      {
        ...role,
        id: assignment.id,
        action: AssignmentEventAction.CREATED,
        schoolName: recorded.length ? null : (assignment.school?.name ?? null),
        programName: recorded.length ? null : (assignment.program?.name ?? null),
        actorName: null,
        createdAt: assignment.createdAt.toISOString(),
      },
      ...recorded,
    ];
  }
}
