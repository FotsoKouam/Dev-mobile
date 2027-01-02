import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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

  @ApiPropertyOptional({ description: 'Version du document au moment de la réponse' })
  versionNumber?: number;

  @ApiProperty({ example: 'Contenu extrait du passage...' })
  content: string;

  @ApiProperty({ example: 0.142857 })
  distance: number;
}

export class CitationDto {
  @ApiProperty({ example: 1, description: 'Numéro du marqueur cité dans answer' })
  marker: number;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  chunkId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174001' })
  documentId: string;

  @ApiProperty({ example: 'Cours_Graphes.pdf' })
  documentName: string;

  @ApiProperty({ example: 'Graphes et algorithmes' })
  spaceName: string;

  @ApiProperty({ example: 1 })
  pageNumber: number;

  @ApiPropertyOptional({ description: 'Version du document au moment de la réponse' })
  versionNumber?: number;

  @ApiPropertyOptional({ description: 'Chapitre, exercice ou espace du passage' })
  location?: string;

  @ApiPropertyOptional({ description: 'Extrait cité (500 caractères au plus)' })
  excerpt?: string;
}

export class AnswerGenerationDto {
  @ApiPropertyOptional({ description: 'Modèle de langage utilisé' })
  model?: string;

  @ApiPropertyOptional()
  temperature?: number;

  @ApiProperty({ description: 'Nombre d échanges précédents transmis au modèle' })
  historyTurns: number;
}

export class SearchAnswerResponseDto {
  @ApiPropertyOptional({ type: AnswerGenerationDto })
  generation?: AnswerGenerationDto;

  @ApiProperty({
    example: 'Le TP de graphes porte sur l algorithme de Dijkstra [1].',
    description: 'Réponse rédigée et sourcée par le modèle ou phrase de repli fixe',
  })
  answer: string;

  @ApiProperty({
    type: [CitationDto],
    description: 'Liste des citations valides référencées dans answer',
  })
  citations: CitationDto[];

  @ApiProperty({
    type: [SearchResultItemDto],
    description: 'Passages documentaires utilisés pour la réponse (sans embedding)',
  })
  sources: SearchResultItemDto[];
}

export class SearchResponseDto {
  @ApiProperty({ type: [SearchResultItemDto] })
  data: SearchResultItemDto[];
}
