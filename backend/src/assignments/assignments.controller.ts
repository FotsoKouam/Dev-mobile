import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AssignmentsService } from './assignments.service.js';
import { CreateAssignmentDto } from './dto/create-assignment.dto.js';
import { UpdateAssignmentDto } from './dto/update-assignment.dto.js';
import { QueryAssignmentDto } from './dto/query-assignment.dto.js';
import { AssignmentResponseDto } from './dto/assignment-response.dto.js';
import { AssignmentStatsResponseDto } from './dto/assignment-stats-response.dto.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { AssignmentHistoryService } from './assignment-history.service.js';
import { AssignmentEventDto, QueryAssignmentEventsDto } from './dto/assignment-event.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator.js';

@ApiTags('assignments')
@ApiBearerAuth()
@Controller('assignments')
export class AssignmentsController {
  constructor(
    private readonly assignmentsService: AssignmentsService,
    private readonly historyService: AssignmentHistoryService,
  ) {}

  @Get('stats')
  @RequirePermissions('manage_assignments')
  @ApiOperation({ summary: 'Obtenir les statistiques globales des affectations' })
  @ApiOkResponse({ description: 'Statistiques des affectations', type: AssignmentStatsResponseDto })
  async getStats(): Promise<AssignmentStatsResponseDto> {
    return this.assignmentsService.getStats();
  }

  @Get()
  @RequirePermissions('manage_assignments')
  @ApiOperation({ summary: 'Lister les affectations avec pagination et filtres' })
  @ApiOkResponse({ description: 'Liste paginée des affectations' })
  async findAll(
    @Query() query: QueryAssignmentDto,
  ): Promise<PaginatedResponseDto<AssignmentResponseDto>> {
    return this.assignmentsService.findAll(query);
  }

  @Post()
  @RequirePermissions('manage_assignments')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer une affectation' })
  @ApiResponse({ status: 201, type: AssignmentResponseDto, description: 'Affectation créée' })
  @ApiBadRequestResponse({ description: 'Incohérence rôle / école / filière' })
  @ApiConflictResponse({ description: 'Affectation identique déjà existante' })
  async create(
    @Body() dto: CreateAssignmentDto,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<AssignmentResponseDto> {
    return this.assignmentsService.create(dto, user?.id);
  }

  @Get('history')
  @RequirePermissions('manage_assignments')
  @ApiOperation({ summary: 'Historique des changements d une affectation ou d un utilisateur' })
  @ApiOkResponse({ type: [AssignmentEventDto] })
  getHistory(@Query() query: QueryAssignmentEventsDto): Promise<AssignmentEventDto[]> {
    return this.historyService.find(query);
  }

  @Get(':id')
  @RequirePermissions('manage_assignments')
  @ApiOperation({ summary: 'Obtenir le détail d une affectation' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  @ApiNotFoundResponse({ description: 'Affectation introuvable' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<AssignmentResponseDto> {
    return this.assignmentsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('manage_assignments')
  @ApiOperation({ summary: 'Modifier une affectation' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  @ApiBadRequestResponse({ description: 'Incohérence rôle / école / filière' })
  @ApiNotFoundResponse({ description: 'Affectation introuvable' })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAssignmentDto,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<AssignmentResponseDto> {
    return this.assignmentsService.update(id, dto, user?.id);
  }

  @Patch(':id/deactivate')
  @RequirePermissions('manage_assignments')
  @ApiOperation({ summary: 'Désactiver une affectation (status: inactive)' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  @ApiNotFoundResponse({ description: 'Affectation introuvable' })
  async deactivate(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<AssignmentResponseDto> {
    return this.assignmentsService.deactivate(id, user?.id);
  }
}
