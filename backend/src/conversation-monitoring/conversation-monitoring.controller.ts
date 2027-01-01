import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator.js';
import { ConversationActivityResponseDto, QueryConversationActivityDto } from './conversation-monitoring.dto.js';
import { ConversationMonitoringService } from './conversation-monitoring.service.js';

@ApiTags('conversation-activity')
@ApiBearerAuth()
@Controller('conversation-activity')
export class ConversationMonitoringController {
  constructor(private readonly monitoringService: ConversationMonitoringService) {}

  @Get()
  @RequirePermissions('manage_programs')
  @ApiOperation({ summary: 'Suivi des conversations et traitements (métadonnées, sans contenu)' })
  @ApiOkResponse({ type: ConversationActivityResponseDto })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryConversationActivityDto,
  ): Promise<ConversationActivityResponseDto> {
    return this.monitoringService.list(user, query);
  }
}
