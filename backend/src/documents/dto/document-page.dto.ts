import { ApiProperty } from '@nestjs/swagger';

export class DocumentPageDto {
  @ApiProperty()
  pageNumber: number;

  @ApiProperty({ description: 'Texte extrait de la page' })
  text: string;
}
