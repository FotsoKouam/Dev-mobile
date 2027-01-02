import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AnswerReportReason, AnswerReportStatus } from '../answer-report.enums.js';

export class AnswerReportSourceDto {
  @ApiProperty()
  documentId: string;

  @ApiProperty()
  documentName: string;

  @ApiProperty()
  spaceName: string;

  @ApiProperty()
  pageNumber: number;
}

export class AnswerReportResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  messageId: string;

  @ApiProperty({ enum: AnswerReportReason })
  reason: AnswerReportReason;

  @ApiPropertyOptional({ nullable: true })
  comment: string | null;

  @ApiProperty({ enum: AnswerReportStatus })
  status: AnswerReportStatus;

  @ApiProperty()
  user: { id: string; name: string; email: string };

  @ApiPropertyOptional({ nullable: true })
  question: string | null;

  @ApiPropertyOptional({ nullable: true })
  answer: string | null;

  @ApiProperty({ type: [AnswerReportSourceDto] })
  citations: AnswerReportSourceDto[];

  @ApiProperty()
  createdAt: string;
}
