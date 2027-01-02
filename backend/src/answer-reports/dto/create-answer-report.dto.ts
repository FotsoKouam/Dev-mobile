import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AnswerReportReason } from '../answer-report.enums.js';

export class CreateAnswerReportDto {
  @ApiProperty({ description: 'Réponse de l assistant à signaler' })
  @IsUUID()
  messageId: string;

  @ApiProperty({ enum: AnswerReportReason })
  @IsEnum(AnswerReportReason)
  reason: AnswerReportReason;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  comment?: string;
}
