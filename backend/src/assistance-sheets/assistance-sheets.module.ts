import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../documents/document.entity.js';
import { Space } from '../spaces/space.entity.js';
import { SpacesModule } from '../spaces/spaces.module.js';
import { AssistanceSheet } from './assistance-sheet.entity.js';
import { AssistanceSheetsController } from './assistance-sheets.controller.js';
import { AssistanceSheetsService } from './assistance-sheets.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([AssistanceSheet, Space, Document]), SpacesModule],
  controllers: [AssistanceSheetsController],
  providers: [AssistanceSheetsService],
})
export class AssistanceSheetsModule {}
