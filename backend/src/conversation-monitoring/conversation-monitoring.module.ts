import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Conversation } from '../conversations/conversation.entity.js';
import { Message } from '../conversations/message.entity.js';
import { ConversationMonitoringController } from './conversation-monitoring.controller.js';
import { ConversationMonitoringService } from './conversation-monitoring.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Conversation, Message])],
  controllers: [ConversationMonitoringController],
  providers: [ConversationMonitoringService],
})
export class ConversationMonitoringModule {}
