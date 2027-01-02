import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MessageRole } from '../conversation.enums.js';

export class MessageCitationDto {
  @ApiProperty({ example: 1, description: 'Numéro du marqueur cité dans le contenu' })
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

  @ApiPropertyOptional({ description: 'Faux si le document a été retiré ou n est plus accessible' })
  available?: boolean;

  @ApiPropertyOptional({ description: 'Chapitre, exercice ou espace du passage' })
  location?: string;

  @ApiPropertyOptional({ description: 'Extrait cité (500 caractères au plus)' })
  excerpt?: string;
}

export class MessageSourceDto {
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

  @ApiProperty({ example: 'Contenu extrait du passage limité à 500 caractères...' })
  content: string;

  @ApiProperty({ example: 0.142857 })
  distance: number;
}

export class MessageResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174001' })
  conversationId: string;

  @ApiProperty({ enum: MessageRole, example: MessageRole.USER })
  role: MessageRole;

  @ApiProperty({ example: 'Quelles sont les consignes pour le TP de graphes ?' })
  content: string;

  @ApiPropertyOptional({ type: [MessageCitationDto], nullable: true })
  citations?: MessageCitationDto[] | null;

  @ApiPropertyOptional({ type: [MessageSourceDto], nullable: true })
  sources?: MessageSourceDto[] | null;

  @ApiPropertyOptional({ nullable: true, description: 'Modèle de langage utilisé' })
  model?: string | null;

  @ApiProperty({ example: '2026-11-30T03:00:00.000Z' })
  createdAt: Date;
}

export class PostMessageResponseDto {
  @ApiProperty({ type: MessageResponseDto })
  userMessage: MessageResponseDto;

  @ApiProperty({ type: MessageResponseDto })
  assistantMessage: MessageResponseDto;
}
