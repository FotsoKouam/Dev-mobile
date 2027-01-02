import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentStatus } from '../../documents/document.enums.js';

export class DailyQuestionsDto {
  @ApiProperty({ example: '2027-01-01' })
  date: string;

  @ApiProperty()
  questions: number;
}

export class ActivitySummaryDto {
  @ApiProperty()
  days: number;

  @ApiProperty()
  questions: number;

  @ApiProperty()
  answers: number;

  @ApiProperty({ description: 'Réponses sans source trouvée' })
  unanswered: number;

  @ApiProperty()
  activeUsers: number;

  @ApiProperty()
  processing: number;

  @ApiProperty()
  errors: number;

  @ApiProperty({ type: [DailyQuestionsDto] })
  daily: DailyQuestionsDto[];
}

export class ConversationActivityDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  user: { id: string; name: string; email: string };

  @ApiProperty()
  questions: number;

  @ApiProperty()
  unanswered: number;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}

export class ProcessingDocumentDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: DocumentStatus })
  status: DocumentStatus;

  @ApiPropertyOptional({ nullable: true })
  errorMessage: string | null;

  @ApiProperty()
  spaceName: string;

  @ApiProperty()
  updatedAt: string;
}
