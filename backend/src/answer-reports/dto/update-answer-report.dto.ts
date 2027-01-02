import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { AnswerReportStatus } from '../answer-report.enums.js';

export class UpdateAnswerReportDto {
  @ApiProperty({ enum: AnswerReportStatus })
  @IsEnum(AnswerReportStatus)
  status: AnswerReportStatus;
}
