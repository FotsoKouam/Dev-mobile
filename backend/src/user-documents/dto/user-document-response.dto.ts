import { ApiProperty } from '@nestjs/swagger';
import { DocumentFileType } from '../../documents/document.enums.js';

/** Document visible par un utilisateur de l'application mobile (version courante seulement). */
export class UserDocumentResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Cours_Graphes.pdf' })
  name: string;

  @ApiProperty({ enum: DocumentFileType, example: DocumentFileType.PDF })
  fileType: DocumentFileType;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174002' })
  spaceId: string;

  @ApiProperty({ example: 'Graphes et algorithmes' })
  spaceName: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174003', description: 'Version courante' })
  versionId: string;

  @ApiProperty({ example: 2 })
  versionNumber: number;

  @ApiProperty({ example: 'application/pdf' })
  mimeType: string;

  @ApiProperty({ example: 1048576, description: 'Taille du fichier en octets' })
  sizeBytes: number;

  @ApiProperty({ example: 'ab12...', description: 'Empreinte SHA-256 du fichier' })
  checksumSha256: string;

  @ApiProperty({ example: '2026-12-20T09:30:00.000Z' })
  updatedAt: string;
}
