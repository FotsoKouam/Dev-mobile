import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { FOLDER_COLOR_PATTERN } from './create-folder.dto.js';

export class UpdateFolderDto {
  @ApiPropertyOptional({ description: 'Nouveau nom', example: 'Maths', maxLength: 80 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({
    description: 'Nouvelle description (null pour l effacer)',
    example: 'Analyse et algèbre',
    maxLength: 200,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string | null;

  @ApiPropertyOptional({ description: 'Nouvelle couleur (#RRGGBB)', example: '#15803D' })
  @IsOptional()
  @IsString()
  @Matches(FOLDER_COLOR_PATTERN)
  color?: string;
}
