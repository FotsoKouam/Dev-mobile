import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { AssistanceSheetsService } from './assistance-sheets.service.js';
import { AssistanceSheetResponseDto, UserAssistanceSheetDto } from './dto/assistance-sheet-response.dto.js';
import { CreateAssistanceSheetDto } from './dto/create-assistance-sheet.dto.js';
import { QueryAssistanceSheetDto } from './dto/query-assistance-sheet.dto.js';
import { UpdateAssistanceSheetDto } from './dto/update-assistance-sheet.dto.js';

@ApiTags('assistance-sheets')
@ApiBearerAuth()
@Controller()
export class AssistanceSheetsController {
  constructor(private readonly assistanceSheetsService: AssistanceSheetsService) {}

  @Get('assistance-sheets')
  @RequirePermissions('manage_spaces')
  @ApiOperation({ summary: 'Lister les fiches d assistance en réalité augmentée' })
  @ApiOkResponse({ description: 'Liste paginée des fiches' })
  findAll(
    @Query() query: QueryAssistanceSheetDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<AssistanceSheetResponseDto>> {
    return this.assistanceSheetsService.findAll(query, user);
  }

  @Get('assistance-sheets/:id')
  @RequirePermissions('manage_spaces')
  @ApiOperation({ summary: 'Obtenir le détail d une fiche' })
  @ApiOkResponse({ type: AssistanceSheetResponseDto })
  @ApiNotFoundResponse({ description: 'Fiche introuvable' })
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AssistanceSheetResponseDto> {
    return this.assistanceSheetsService.findOne(id, user);
  }

  @Post('assistance-sheets')
  @RequirePermissions('manage_spaces')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer une fiche liée à un objet' })
  @ApiCreatedResponse({ type: AssistanceSheetResponseDto })
  @ApiBadRequestResponse({ description: 'Données invalides ou document de preuve d un autre espace' })
  @ApiNotFoundResponse({ description: 'Espace introuvable' })
  @ApiConflictResponse({ description: 'Code déjà utilisé' })
  create(
    @Body() dto: CreateAssistanceSheetDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AssistanceSheetResponseDto> {
    return this.assistanceSheetsService.create(dto, user);
  }

  @Patch('assistance-sheets/:id')
  @RequirePermissions('manage_spaces')
  @ApiOperation({ summary: 'Modifier ou désactiver une fiche (le code ne change pas)' })
  @ApiOkResponse({ type: AssistanceSheetResponseDto })
  @ApiNotFoundResponse({ description: 'Fiche ou espace introuvable' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAssistanceSheetDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AssistanceSheetResponseDto> {
    return this.assistanceSheetsService.update(id, dto, user);
  }

  @Get('me/assistance-sheets/:code')
  @ApiOperation({ summary: 'Ouvrir la fiche d un objet à partir du code lu dans son QR code' })
  @ApiOkResponse({ type: UserAssistanceSheetDto })
  @ApiNotFoundResponse({ description: 'Fiche introuvable, inactive ou non autorisée' })
  findForUser(@Param('code') code: string, @CurrentUser() user: AuthenticatedUser): Promise<UserAssistanceSheetDto> {
    return this.assistanceSheetsService.findForUser(code, user);
  }
}
