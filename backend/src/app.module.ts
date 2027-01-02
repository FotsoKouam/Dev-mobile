import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { HealthController } from './monitoring/health.controller.js';
import { RequestTimingInterceptor } from './monitoring/request-timing.interceptor.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { SchoolsModule } from './schools/schools.module.js';
import { ProgramsModule } from './programs/programs.module.js';
import { RolesModule } from './roles/roles.module.js';
import { UsersModule } from './users/users.module.js';
import { AssignmentsModule } from './assignments/assignments.module.js';
import { SpacesModule } from './spaces/spaces.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AuditModule } from './audit/audit.module.js';
import { SearchModule } from './search/search.module.js';
import { UserDocumentsModule } from './user-documents/user-documents.module.js';
import { ConversationsModule } from './conversations/conversations.module.js';
import { FoldersModule } from './folders/folders.module.js';
import { AnswerReportsModule } from './answer-reports/answer-reports.module.js';
import { ActivityModule } from './activity/activity.module.js';
import { AssistanceSheetsModule } from './assistance-sheets/assistance-sheets.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        const databaseSsl = configService.get<string>('DATABASE_SSL');
        const isSsl = databaseSsl === 'true';

        return {
          type: 'postgres',
          url: databaseUrl,
          namingStrategy: new SnakeNamingStrategy(),
          synchronize: false,
          migrationsRun: false,
          ssl: isSsl ? { rejectUnauthorized: true } : false,
          autoLoadEntities: true,
        };
      },
    }),
    SchoolsModule,
    ProgramsModule,
    RolesModule,
    UsersModule,
    AssignmentsModule,
    SpacesModule,
    DocumentsModule,
    AuthModule,
    AuditModule,
    SearchModule,
    UserDocumentsModule,
    ConversationsModule,
    FoldersModule,
    AnswerReportsModule,
    ActivityModule,
    AssistanceSheetsModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService, { provide: APP_INTERCEPTOR, useClass: RequestTimingInterceptor }],
})
export class AppModule {}
