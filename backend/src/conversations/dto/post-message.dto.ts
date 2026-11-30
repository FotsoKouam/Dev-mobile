import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class PostMessageDto {
  @ApiProperty({
    description: 'Question posée par l utilisateur (3 à 500 caractères)',
    example: 'Quelles sont les consignes pour le TP de graphes ?',
    minLength: 3,
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @Length(3, 500)
  question: string;
}
