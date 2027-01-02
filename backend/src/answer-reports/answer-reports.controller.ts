import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { AnswerReportsService } from './answer-reports.service.js';
import { AnswerReportResponseDto } from './dto/answer-report-response.dto.js';
import { CreateAnswerReportDto } from './dto/create-answer-report.dto.js';
import { QueryAnswerReportDto } from './dto/query-answer-report.dto.js';
import { UpdateAnswerReportDto } from './dto/update-answer-report.dto.js';

@ApiTags('answer-reports')
@ApiBearerAuth()
@Controller('answer-reports')
export class AnswerReportsController {
  constructor(private readonly answerReportsService: AnswerReportsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Signaler une réponse reçue dans une de ses conversations' })
  @ApiCreatedResponse({ description: 'Signalement enregistré' })
  @ApiNotFoundResponse({ description: 'Réponse introuvable ou reçue par un autre utilisateur' })
  create(@Body() dto: CreateAnswerReportDto, @CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.answerReportsService.create(user.id, dto);
  }

  @Delete(':messageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Annuler son signalement' })
  @ApiNoContentResponse({ description: 'Signalement retiré' })
  cancel(
    @Param('messageId', new ParseUUIDPipe()) messageId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.answerReportsService.cancel(user.id, messageId);
  }

  @Get()
  @RequirePermissions('view_audit_log')
  @ApiOperation({ summary: 'Lister les réponses signalées' })
  @ApiOkResponse({ description: 'Liste paginée des signalements' })
  findAll(
    @Query() query: QueryAnswerReportDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<AnswerReportResponseDto>> {
    return this.answerReportsService.findAll(query, user);
  }

  @Patch(':id')
  @RequirePermissions('view_audit_log')
  @ApiOperation({ summary: 'Marquer un signalement comme traité ou à traiter' })
  @ApiOkResponse({ type: AnswerReportResponseDto })
  @ApiNotFoundResponse({ description: 'Signalement introuvable' })
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAnswerReportDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AnswerReportResponseDto> {
    return this.answerReportsService.updateStatus(id, dto.status, user);
  }
}
