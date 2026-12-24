import { ApiProperty } from '@nestjs/swagger';

export class FolderResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Révisions Bac' })
  name: string;

  @ApiProperty({ example: 'Fiches de synthèse', nullable: true, type: String })
  description: string | null;

  @ApiProperty({ example: '#F59E0B' })
  color: string;

  @ApiProperty({ example: 3, description: 'Nombre de conversations rangées dans le dossier' })
  conversationCount: number;

  @ApiProperty({ example: '2026-11-30T03:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-11-30T03:05:00.000Z' })
  updatedAt: Date;
}
