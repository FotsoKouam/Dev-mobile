import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import type { Relation } from 'typeorm';
import { BaseEntity } from '../common/base.entity.js';
import { Space } from '../spaces/space.entity.js';
import { AssistanceSheetStatus } from './assistance-sheet.enums.js';

export interface AssistanceStepData {
  title: string;
  instruction: string;
  warning?: string | null;
  documentId?: string | null;
  pageNumber?: number | null;
  excerpt?: string | null;
}

@Entity('assistance_sheets')
@Index('UQ_assistance_sheets_code', ['code'], { unique: true })
export class AssistanceSheet extends BaseEntity {
  @Column({ type: 'varchar', length: 40 })
  code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  location: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'uuid' })
  spaceId: string;

  @ManyToOne(() => Space, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'space_id' })
  space: Relation<Space>;

  @Column({ type: 'jsonb' })
  steps: AssistanceStepData[];

  @Column({ type: 'varchar', length: 20, default: AssistanceSheetStatus.ACTIVE })
  status: AssistanceSheetStatus;
}
