import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Message } from '../conversations/message.entity.js';
import { Space } from '../spaces/space.entity.js';
import { AnswerReport } from './answer-report.entity.js';
import { AnswerReportsController } from './answer-reports.controller.js';
import { AnswerReportsService } from './answer-reports.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([AnswerReport, Message, Space])],
  controllers: [AnswerReportsController],
  providers: [AnswerReportsService],
})
export class AnswerReportsModule {}
