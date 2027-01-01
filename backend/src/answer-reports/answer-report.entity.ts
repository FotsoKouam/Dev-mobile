import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import type { Relation } from 'typeorm';
import { BaseEntity } from '../common/base.entity.js';
import { Message } from '../conversations/message.entity.js';
import { User } from '../users/user.entity.js';

export enum ReportReason {
  WRONG = 'wrong',
  OUTDATED = 'outdated',
  UNSUPPORTED = 'unsupported',
  OTHER = 'other',
}

@Entity('answer_reports')
@Unique('UQ_answer_reports_message_user', ['messageId', 'userId'])
export class AnswerReport extends BaseEntity {
  @Column({ type: 'uuid' })
  messageId: string;

  @ManyToOne(() => Message, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'message_id' })
  message: Relation<Message>;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ type: 'varchar', length: 20 })
  reason: ReportReason;

  @Column({ type: 'varchar', length: 500, nullable: true })
  comment: string | null;
}
