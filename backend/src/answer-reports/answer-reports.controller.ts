import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator.js';
import { AnswerReportsService } from './answer-reports.service.js';
import { CreateAnswerReportDto } from './dto/create-answer-report.dto.js';
import { QueryAnswerReportsDto } from './dto/query-answer-reports.dto.js';

@ApiTags('answer-reports')
@ApiBearerAuth()
@Controller('answer-reports')
export class AnswerReportsController {
  constructor(private readonly reportsService: AnswerReportsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Signaler une réponse de l assistant' })
  @ApiCreatedResponse({ description: 'Signalement enregistré' })
  @ApiUnprocessableEntityResponse({ description: 'Réponse introuvable dans les conversations de l utilisateur' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAnswerReportDto) {
    return this.reportsService.create(user.id, dto);
  }

  @Delete(':messageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Retirer son signalement' })
  @ApiNoContentResponse()
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('messageId', new ParseUUIDPipe()) messageId: string,
  ): Promise<void> {
    return this.reportsService.cancel(user.id, messageId);
  }

  @Get()
  @RequirePermissions('manage_programs')
  @ApiOperation({ summary: 'Lister les réponses signalées (portail d administration)' })
  @ApiOkResponse({ description: 'Liste paginée' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: QueryAnswerReportsDto) {
    return this.reportsService.list(user, query);
  }
}
