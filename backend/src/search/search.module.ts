import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chunk } from '../documents/chunk/chunk.entity.js';
import { Assignment } from '../assignments/assignment.entity.js';
import { SpacesModule } from '../spaces/spaces.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { LlmModule } from '../llm/llm.module.js';
import { SearchService } from './search.service.js';
import { SearchController } from './search.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Chunk, Assignment]),
    SpacesModule,
    DocumentsModule,
    LlmModule,
  ],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
