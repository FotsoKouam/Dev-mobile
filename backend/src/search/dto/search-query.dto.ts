import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, Length } from 'class-validator';

export class SearchQueryDto {
  @ApiProperty({
    description: 'Question posée par l utilisateur pour la recherche documentaire',
    minLength: 3,
    maxLength: 500,
    example: 'Quelles sont les consignes pour le TP de graphes ?',
  })
  @IsString()
  @IsNotEmpty()
  @Length(3, 500)
  question: string;

  @ApiPropertyOptional({
    description: 'Nombre maximum de passages à retourner (défaut 5, max 20)',
    minimum: 1,
    maximum: 20,
    default: 5,
    example: 5,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}
