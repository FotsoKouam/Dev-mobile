import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuditIntegrityResponseDto {
  @ApiProperty({ description: 'Vrai si aucun événement n a été modifié, retiré ou inséré après coup' })
  intact: boolean;

  @ApiProperty()
  total: number;

  @ApiPropertyOptional({ nullable: true, description: 'Numéro du premier événement dont la preuve ne correspond plus' })
  brokenAt: number | null;
}
