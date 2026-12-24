import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateConversationDto {
  @ApiPropertyOptional({
    description: 'Titre de la conversation (par défaut: "Nouvelle conversation")',
    example: 'Préparation du TP de graphes',
    maxLength: 120,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({
    description: 'Dossier dans lequel ranger la nouvelle conversation',
    example: '123e4567-e89b-12d3-a456-426614174002',
    nullable: true,
    type: String,
  })
  @IsOptional()
  @IsUUID()
  folderId?: string | null;
}
