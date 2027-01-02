import { ApiProperty } from '@nestjs/swagger';
import { AssistanceSheetStatus } from '../assistance-sheet.enums.js';

export class AssistanceStepResponseDto {
  @ApiProperty()
  title: string;

  @ApiProperty()
  instruction: string;

  @ApiProperty({ nullable: true, type: String })
  warning: string | null;

  @ApiProperty({ nullable: true, type: String })
  documentId: string | null;

  @ApiProperty({ nullable: true, type: String })
  documentName: string | null;

  @ApiProperty({ nullable: true, type: Number })
  pageNumber: number | null;

  @ApiProperty({ nullable: true, type: String })
  excerpt: string | null;
}

export class AssistanceSheetResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'PROJ-A12' })
  code: string;

  @ApiProperty({ example: 'CAMPUSIA-AR:PROJ-A12', description: 'Texte à mettre dans le QR code' })
  qrContent: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true, type: String })
  location: string | null;

  @ApiProperty({ nullable: true, type: String })
  description: string | null;

  @ApiProperty()
  space: { id: string; name: string };

  @ApiProperty({ nullable: true })
  school: { id: string; name: string } | null;

  @ApiProperty({ type: [AssistanceStepResponseDto] })
  steps: AssistanceStepResponseDto[];

  @ApiProperty({ enum: AssistanceSheetStatus })
  status: AssistanceSheetStatus;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}

export class AssistanceProofDto {
  @ApiProperty()
  documentId: string;

  @ApiProperty()
  documentName: string;

  @ApiProperty({ nullable: true, type: Number })
  page: number | null;

  @ApiProperty({ nullable: true, type: String })
  excerpt: string | null;
}

export class UserAssistanceStepDto {
  @ApiProperty()
  title: string;

  @ApiProperty()
  instruction: string;

  @ApiProperty({ nullable: true, type: String })
  warning: string | null;

  @ApiProperty({ nullable: true, type: AssistanceProofDto })
  proof: AssistanceProofDto | null;
}

export class UserAssistanceSheetDto {
  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true, type: String })
  location: string | null;

  @ApiProperty({ nullable: true, type: String })
  description: string | null;

  @ApiProperty({ nullable: true, type: String })
  spaceName: string | null;

  @ApiProperty({ type: [UserAssistanceStepDto] })
  steps: UserAssistanceStepDto[];

  @ApiProperty()
  updatedAt: string;
}
