import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../users/user.entity.js';
import { Assignment } from './assignment.entity.js';
import { AssignmentEventAction } from './enums/assignment-event-action.enum.js';

@Entity('assignment_events')
@Index('IDX_assignment_events_assignment_id', ['assignmentId'])
export class AssignmentEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  assignmentId: string;

  @ManyToOne(() => Assignment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assignment_id' })
  assignment: Relation<Assignment>;

  @Column({ type: 'uuid', nullable: true })
  actorId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'actor_id' })
  actor: Relation<User | null>;

  @Column({ type: 'varchar', length: 20 })
  action: AssignmentEventAction;

  @Column({ type: 'varchar', length: 150, nullable: true })
  schoolName: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  programName: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
