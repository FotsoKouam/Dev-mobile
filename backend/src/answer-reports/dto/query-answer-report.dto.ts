import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { AnswerReportReason, AnswerReportStatus } from '../answer-report.enums.js';

export class QueryAnswerReportDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({ enum: AnswerReportStatus })
  @IsOptional()
  @IsEnum(AnswerReportStatus)
  status?: AnswerReportStatus;

  @ApiPropertyOptional({ enum: AnswerReportReason })
  @IsOptional()
  @IsEnum(AnswerReportReason)
  reason?: AnswerReportReason;

  @ApiPropertyOptional({ description: 'Recherche dans la réponse, le commentaire ou le nom' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
