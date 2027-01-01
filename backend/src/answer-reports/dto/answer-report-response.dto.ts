import { ApiProperty } from '@nestjs/swagger';
import { ReportReason } from '../answer-report.entity.js';

export class ReportedCitationDto {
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

  @ApiProperty({ enum: ReportReason })
  reason: ReportReason;

  @ApiProperty({ nullable: true })
  comment: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  reporter: { id: string; name: string; email: string };

  @ApiProperty({ nullable: true, description: 'null si la réponse cite un espace personnel' })
  question: string | null;

  @ApiProperty({ nullable: true, description: 'null si la réponse cite un espace personnel' })
  answer: string | null;

  @ApiProperty({ type: [ReportedCitationDto] })
  citations: ReportedCitationDto[];
}
