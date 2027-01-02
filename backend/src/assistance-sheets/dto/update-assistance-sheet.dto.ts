import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { AssistanceSheetStatus } from '../assistance-sheet.enums.js';
import { CreateAssistanceSheetDto } from './create-assistance-sheet.dto.js';

export class UpdateAssistanceSheetDto extends PartialType(OmitType(CreateAssistanceSheetDto, ['code'] as const)) {
  @ApiPropertyOptional({ enum: AssistanceSheetStatus })
  @IsOptional()
  @IsEnum(AssistanceSheetStatus)
  status?: AssistanceSheetStatus;
}
