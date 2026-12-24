import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

/** Couleur au format hexadécimal #RRGGBB. */
export const FOLDER_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export class CreateFolderDto {
  @ApiProperty({ description: 'Nom du dossier', example: 'Révisions Bac', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @ApiPropertyOptional({
    description: 'Description courte',
    example: 'Fiches de synthèse et annales corrigées',
    maxLength: 200,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string | null;

  @ApiPropertyOptional({
    description: 'Couleur du dossier (#RRGGBB, par défaut #001F3F)',
    example: '#F59E0B',
  })
  @IsOptional()
  @IsString()
  @Matches(FOLDER_COLOR_PATTERN)
  color?: string;
}
