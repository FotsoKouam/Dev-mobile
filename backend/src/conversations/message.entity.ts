import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Conversation } from './conversation.entity.js';
import { MessageRole } from './conversation.enums.js';

export interface MessageCitation {
  marker: number;
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceName: string;
  pageNumber: number;
  versionNumber?: number;
  location?: string;
  excerpt?: string;
}

export interface MessageSource {
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceId: string;
  spaceName: string;
  pageNumber: number;
  versionNumber?: number;
  content: string;
  distance: number;
}

export interface MessageGeneration {
  temperature?: number;
  historyTurns: number;
}

@Entity('messages')
@Index('IDX_messages_conversation_id_created_at', ['conversationId', 'createdAt'])
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'conversation_id', type: 'uuid' })
  conversationId: string;

  @ManyToOne(() => Conversation, (conversation) => conversation.messages, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Relation<Conversation>;

  @Column({ type: 'varchar', length: 10 })
  role: MessageRole;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  citations: MessageCitation[] | null;

  @Column({ type: 'jsonb', nullable: true })
  sources: MessageSource[] | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  model?: string | null;

  @Column({ type: 'jsonb', nullable: true })
  generation?: MessageGeneration | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
