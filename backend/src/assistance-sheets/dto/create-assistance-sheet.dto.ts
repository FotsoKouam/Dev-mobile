import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const SHEET_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,39}$/;

export class AssistanceStepDto {
  @ApiProperty({ example: 'Contrôler la lampe', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiProperty({ example: 'Retirez le capot latéral.', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  instruction: string;

  @ApiPropertyOptional({ description: 'Avertissement à lire avant de confirmer l étape', maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  warning?: string | null;

  @ApiPropertyOptional({ description: 'Document qui justifie l étape (même espace que la fiche)', nullable: true })
  @IsOptional()
  @IsUUID()
  documentId?: string | null;

  @ApiPropertyOptional({ example: 3, minimum: 1, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  pageNumber?: number | null;

  @ApiPropertyOptional({ description: 'Passage cité, surligné dans le document', maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  excerpt?: string | null;
}

export class CreateAssistanceSheetDto {
  @ApiProperty({ example: 'PROJ-A12' })
  @IsString()
  @Matches(SHEET_CODE_PATTERN, { message: 'code doit contenir de 2 à 40 majuscules, chiffres ou tirets' })
  code: string;

  @ApiProperty({ example: 'Vidéoprojecteur salle A12', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ example: 'Bâtiment A · Salle A12', maxLength: 120, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  location?: string | null;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({ description: 'Espace de la fiche : il décide de qui peut l ouvrir' })
  @IsUUID()
  spaceId: string;

  @ApiProperty({ type: [AssistanceStepDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => AssistanceStepDto)
  steps: AssistanceStepDto[];
}
