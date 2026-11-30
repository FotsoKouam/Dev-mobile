import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ConversationStatus } from '../conversation.enums.js';

export class UpdateConversationDto {
  @ApiPropertyOptional({
    description: 'Nouveau titre de la conversation',
    example: 'Algorithmes de Dijkstra et Bellman-Ford',
    maxLength: 120,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({
    description: 'Statut de la conversation (active ou archived)',
    enum: ConversationStatus,
    example: ConversationStatus.ARCHIVED,
  })
  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;
}
