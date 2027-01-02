import { ApiProperty } from '@nestjs/swagger';
import { DocumentPageDto } from '../../documents/dto/document-page.dto.js';

export class UserDocumentPagesResponseDto {
  @ApiProperty()
  documentId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  versionId: string;

  @ApiProperty()
  versionNumber: number;

  @ApiProperty({ type: [DocumentPageDto] })
  pages: DocumentPageDto[];
}
