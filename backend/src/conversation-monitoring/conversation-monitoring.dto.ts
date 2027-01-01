import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class QueryConversationActivityDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;

  @ApiPropertyOptional({ description: 'Nom ou adresse de l utilisateur' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

/** Métadonnées seulement : ni titre ni messages (le contenu des échanges reste privé). */
export class ConversationActivityDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  user: { name: string; email: string };

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  questionCount: number;

  @ApiProperty({ description: 'Réponses « information introuvable »' })
  unansweredCount: number;

  @ApiProperty({ description: 'Questions restées sans réponse (traitement en échec ou en cours)' })
  failedCount: number;
}

export class ConversationActivityResponseDto {
  @ApiProperty({ type: [ConversationActivityDto] })
  data: ConversationActivityDto[];

  @ApiProperty()
  meta: { page: number; limit: number; total: number };

  @ApiProperty()
  summary: { conversations: number; questions: number; unanswered: number; failed: number };
}
