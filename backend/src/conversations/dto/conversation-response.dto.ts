import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ConversationStatus } from '../conversation.enums.js';
import { MessageResponseDto } from './message-response.dto.js';

export class ConversationListItemDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174001' })
  userId: string;

  @ApiProperty({ example: 'Préparation du TP de graphes' })
  title: string;

  @ApiProperty({ enum: ConversationStatus, example: ConversationStatus.ACTIVE })
  status: ConversationStatus;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174002',
    nullable: true,
    type: String,
    description: 'Dossier de rangement, null si la conversation est sans dossier',
  })
  folderId: string | null;

  @ApiProperty({ example: '2026-11-30T03:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-11-30T03:05:00.000Z' })
  updatedAt: Date;
}

export class ConversationDetailDto extends ConversationListItemDto {
  @ApiProperty({ type: [MessageResponseDto] })
  messages: MessageResponseDto[];

  @ApiPropertyOptional({
    description: 'Métadonnées de pagination des messages',
    example: { page: 1, limit: 50, total: 12 },
  })
  messagesMeta?: {
    page: number;
    limit: number;
    total: number;
  };
}

export class ConversationPaginationMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 42 })
  total: number;
}

export class ConversationListResponseDto {
  @ApiProperty({ type: [ConversationListItemDto] })
  data: ConversationListItemDto[];

  @ApiProperty({ type: ConversationPaginationMetaDto })
  meta: ConversationPaginationMetaDto;
}
