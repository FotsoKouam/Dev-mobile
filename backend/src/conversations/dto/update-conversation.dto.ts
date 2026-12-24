import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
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

  @ApiPropertyOptional({
    description: 'Dossier de rangement (null pour « sans dossier »)',
    example: '123e4567-e89b-12d3-a456-426614174002',
    nullable: true,
    type: String,
  })
  @IsOptional()
  @IsUUID()
  folderId?: string | null;
}
