import { ApiProperty } from '@nestjs/swagger';

export class SearchResultItemDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  chunkId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174001' })
  documentId: string;

  @ApiProperty({ example: 'Cours_Graphes.pdf' })
  documentName: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174002' })
  spaceId: string;

  @ApiProperty({ example: 'Graphes et algorithmes' })
  spaceName: string;

  @ApiProperty({ example: 1 })
  pageNumber: number;

  @ApiProperty({ example: 'Contenu extrait du passage...' })
  content: string;

  @ApiProperty({ example: 0.142857 })
  distance: number;
}

export class SearchResponseDto {
  @ApiProperty({ type: [SearchResultItemDto] })
  data: SearchResultItemDto[];
}
