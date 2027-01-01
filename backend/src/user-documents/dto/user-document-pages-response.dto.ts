import { ApiProperty } from '@nestjs/swagger';

export class DocumentPageDto {
  @ApiProperty({ example: 1 })
  pageNumber: number;

  @ApiProperty()
  text: string;
}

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
