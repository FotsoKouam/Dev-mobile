import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { FoldersService } from './folders.service.js';
import { CreateFolderDto } from './dto/create-folder.dto.js';
import { UpdateFolderDto } from './dto/update-folder.dto.js';
import { FolderResponseDto } from './dto/folder-response.dto.js';

@ApiTags('folders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('folders')
export class FoldersController {
  constructor(private readonly foldersService: FoldersService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lister les dossiers de conversations de l utilisateur connecté' })
  @ApiOkResponse({ type: [FolderResponseDto] })
  @ApiForbiddenResponse({ description: 'Accès refusé aux rôles platform_admin et school_admin' })
  async listFolders(@CurrentUser() user: AuthenticatedUser): Promise<FolderResponseDto[]> {
    return this.foldersService.listFolders({ id: user.id, isPlatformAdmin: user.isPlatformAdmin });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer un dossier de conversations' })
  @ApiCreatedResponse({ type: FolderResponseDto })
  @ApiForbiddenResponse({ description: 'Accès refusé aux rôles platform_admin et school_admin' })
  async createFolder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFolderDto,
  ): Promise<FolderResponseDto> {
    return this.foldersService.createFolder(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      dto,
    );
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Modifier le nom, la description ou la couleur d un dossier' })
  @ApiOkResponse({ type: FolderResponseDto })
  @ApiNotFoundResponse({ description: 'Dossier introuvable ou n appartenant pas à l utilisateur' })
  @ApiForbiddenResponse({ description: 'Accès refusé aux rôles platform_admin et school_admin' })
  async updateFolder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFolderDto,
  ): Promise<FolderResponseDto> {
    return this.foldersService.updateFolder(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      id,
      dto,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Supprimer un dossier (ses conversations repassent sans dossier, elles ne sont pas supprimées)',
  })
  @ApiNoContentResponse({ description: 'Dossier supprimé' })
  @ApiNotFoundResponse({ description: 'Dossier introuvable ou n appartenant pas à l utilisateur' })
  @ApiForbiddenResponse({ description: 'Accès refusé aux rôles platform_admin et school_admin' })
  async deleteFolder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    await this.foldersService.deleteFolder(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      id,
    );
  }
}
