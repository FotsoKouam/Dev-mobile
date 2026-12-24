import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Folder } from './folder.entity.js';
import { Conversation } from '../conversations/conversation.entity.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { FoldersService } from './folders.service.js';
import { FoldersController } from './folders.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Folder, Conversation]), ConversationsModule],
  controllers: [FoldersController],
  providers: [FoldersService],
})
export class FoldersModule {}
