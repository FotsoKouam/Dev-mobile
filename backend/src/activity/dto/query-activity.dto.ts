import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { DocumentStatus } from '../../documents/document.enums.js';

export const PROCESSING_STATUSES = [
  DocumentStatus.PENDING,
  DocumentStatus.OCR,
  DocumentStatus.SEGMENTATION,
  DocumentStatus.INDEXING,
];

export const UNFINISHED_STATUSES = [...PROCESSING_STATUSES, DocumentStatus.ERROR];

export class QueryPageDto {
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
}

export class QueryConversationActivityDto extends QueryPageDto {
  @ApiPropertyOptional({ description: 'Recherche sur le nom ou l e-mail' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class QueryProcessingDto extends QueryPageDto {
  @ApiPropertyOptional({ enum: UNFINISHED_STATUSES })
  @IsOptional()
  @IsIn(UNFINISHED_STATUSES)
  status?: DocumentStatus;
}

export class QueryActivitySummaryDto {
  @ApiPropertyOptional({ default: 14, minimum: 7, maximum: 90 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(7)
  @Max(90)
  days: number = 14;
}
