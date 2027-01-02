import { Chunk } from '../documents/chunk/chunk.entity.js';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../documents/document.entity.js';
import { DocumentVersion } from '../documents/document-version.entity.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { SpacesModule } from '../spaces/spaces.module.js';
import { UserDocumentsController } from './user-documents.controller.js';
import { UserDocumentsService } from './user-documents.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Document, DocumentVersion, Chunk]), DocumentsModule, SpacesModule],
  controllers: [UserDocumentsController],
  providers: [UserDocumentsService],
  exports: [UserDocumentsService],
})
export class UserDocumentsModule {}
