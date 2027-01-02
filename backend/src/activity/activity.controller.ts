import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { ActivityService } from './activity.service.js';
import { ActivitySummaryDto, ConversationActivityDto, ProcessingDocumentDto } from './dto/activity-response.dto.js';
import { QueryActivitySummaryDto, QueryConversationActivityDto, QueryProcessingDto } from './dto/query-activity.dto.js';

@ApiTags('activity')
@ApiBearerAuth()
@Controller('activity')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get('summary')
  @RequirePermissions('view_audit_log')
  @ApiOperation({ summary: 'Compteurs des questions et des traitements sur une période' })
  @ApiOkResponse({ type: ActivitySummaryDto })
  getSummary(
    @Query() query: QueryActivitySummaryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ActivitySummaryDto> {
    return this.activityService.getSummary(query.days, user);
  }

  @Get('conversations')
  @RequirePermissions('view_audit_log')
  @ApiOperation({ summary: 'Suivre les conversations sans exposer leur contenu' })
  @ApiOkResponse({ description: 'Liste paginée des conversations' })
  getConversations(
    @Query() query: QueryConversationActivityDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<ConversationActivityDto>> {
    return this.activityService.getConversations(query, user);
  }

  @Get('processing')
  @RequirePermissions('view_audit_log')
  @ApiOperation({ summary: 'Suivre les documents en traitement ou en erreur' })
  @ApiOkResponse({ description: 'Liste paginée des documents non disponibles' })
  getProcessing(
    @Query() query: QueryProcessingDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<ProcessingDocumentDto>> {
    return this.activityService.getProcessing(query, user);
  }
}
