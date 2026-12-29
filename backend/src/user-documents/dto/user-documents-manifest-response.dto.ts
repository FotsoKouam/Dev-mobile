import { ApiProperty } from '@nestjs/swagger';

/** Une ligne du manifeste : de quoi décider quoi (re)télécharger sans rien télécharger. */
export class ManifestItemDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174003' })
  versionId: string;

  @ApiProperty({ example: 2 })
  versionNumber: number;

  @ApiProperty({ example: 1048576 })
  sizeBytes: number;

  @ApiProperty({ example: 'ab12...' })
  checksumSha256: string;
}

export class UserDocumentsManifestResponseDto {
  @ApiProperty({
    type: [ManifestItemDto],
    description:
      'Tous les documents accessibles aujourd hui. Un document présent sur le téléphone mais absent de cette liste doit être supprimé du téléphone.',
  })
  items: ManifestItemDto[];

  @ApiProperty({ example: '2026-12-29T10:00:00.000Z' })
  generatedAt: string;
}
