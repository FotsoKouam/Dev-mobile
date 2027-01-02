import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Conversation } from './conversation.entity.js';
import { Message } from './message.entity.js';
import { Folder } from '../folders/folder.entity.js';
import { Assignment } from '../assignments/assignment.entity.js';
import { SearchModule } from '../search/search.module.js';
import { UserDocumentsModule } from '../user-documents/user-documents.module.js';
import { ConversationsService } from './conversations.service.js';
import { ConversationsController } from './conversations.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, Message, Assignment, Folder]),
    SearchModule,
    UserDocumentsModule,
  ],
  controllers: [ConversationsController],
  providers: [ConversationsService],
  exports: [ConversationsService],
})
export class ConversationsModule {}
