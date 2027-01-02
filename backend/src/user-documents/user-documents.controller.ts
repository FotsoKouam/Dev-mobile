import { Controller, Get, Param, ParseIntPipe, ParseUUIDPipe, Query, Res, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { UserDocumentPagesResponseDto } from './dto/user-document-pages-response.dto.js';
import { UserDocumentsService } from './user-documents.service.js';
import { QueryUserDocumentsDto } from './dto/query-user-documents.dto.js';
import { UserDocumentResponseDto } from './dto/user-document-response.dto.js';
import { UserDocumentsManifestResponseDto } from './dto/user-documents-manifest-response.dto.js';

@ApiTags('me-documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me/documents')
export class UserDocumentsController {
  constructor(private readonly userDocumentsService: UserDocumentsService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les documents que l utilisateur est autorisé à consulter' })
  @ApiOkResponse({ description: 'Liste paginée des documents disponibles' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryUserDocumentsDto,
  ): Promise<PaginatedResponseDto<UserDocumentResponseDto>> {
    return this.userDocumentsService.list(user, query);
  }

  @Get('manifest')
  @ApiOperation({ summary: 'Liste légère des documents autorisés pour la synchronisation hors connexion' })
  @ApiOkResponse({ type: UserDocumentsManifestResponseDto })
  manifest(@CurrentUser() user: AuthenticatedUser): Promise<UserDocumentsManifestResponseDto> {
    return this.userDocumentsService.manifest(user);
  }

  @Get(':id/pages')
  @ApiOperation({ summary: 'Texte d un document autorisé, page par page (PDF, images, Word, PowerPoint)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page citée : renvoie cette page et ses voisines' })
  @ApiOkResponse({ type: UserDocumentPagesResponseDto })
  @ApiNotFoundResponse({ description: 'Document introuvable ou non autorisé' })
  pages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
  ): Promise<UserDocumentPagesResponseDto> {
    return this.userDocumentsService.pages(user, id, page);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Télécharger la version courante d un document autorisé' })
  @ApiOkResponse({ description: 'Flux du fichier' })
  @ApiNotFoundResponse({ description: 'Document introuvable ou non autorisé' })
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.userDocumentsService.download(user, id);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  }
}
