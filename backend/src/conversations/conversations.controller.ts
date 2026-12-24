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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { PostMessageDto } from './dto/post-message.dto.js';
import { UpdateConversationDto } from './dto/update-conversation.dto.js';
import {
  ConversationDetailDto,
  ConversationListItemDto,
  ConversationListResponseDto,
} from './dto/conversation-response.dto.js';
import { PostMessageResponseDto } from './dto/message-response.dto.js';

@ApiTags('conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer une nouvelle conversation vide pour l utilisateur connecté' })
  @ApiCreatedResponse({
    description: 'Conversation créée avec succès',
    type: ConversationListItemDto,
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  async createConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateConversationDto,
  ): Promise<ConversationListItemDto> {
    return this.conversationsService.createConversation(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      dto,
    );
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Lister les conversations de l utilisateur connecté (filtre facultatif folderId)',
  })
  @ApiQuery({ name: 'folderId', required: false, description: 'Ne renvoyer que les conversations de ce dossier' })
  @ApiNotFoundResponse({ description: 'Dossier introuvable ou n appartenant pas à l utilisateur' })
  @ApiOkResponse({
    description: 'Liste paginée des conversations',
    type: ConversationListResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  async listConversations(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('folderId', new ParseUUIDPipe({ optional: true })) folderId?: string,
  ): Promise<ConversationListResponseDto> {
    return this.conversationsService.listConversations(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      page,
      limit,
      folderId,
    );
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Récupérer le détail d une conversation et ses messages' })
  @ApiOkResponse({
    description: 'Conversation et historique des messages',
    type: ConversationDetailDto,
  })
  @ApiNotFoundResponse({
    description: 'Conversation introuvable ou n appartenant pas à l utilisateur',
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  async getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ConversationDetailDto> {
    return this.conversationsService.getConversation(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      id,
      page,
      limit,
    );
  }

  @Post(':id/messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Envoyer une question dans une conversation et obtenir la réponse assistant sourcée via le pipeline RAG',
  })
  @ApiCreatedResponse({
    description: 'Messages utilisateur et assistant enregistrés avec succès',
    type: PostMessageResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Conversation introuvable ou n appartenant pas à l utilisateur',
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  @ApiServiceUnavailableResponse({
    description: 'Échec temporaire du service de recherche ou de génération LLM',
  })
  async postMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: PostMessageDto,
  ): Promise<PostMessageResponseDto> {
    return this.conversationsService.postMessage(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      id,
      dto,
    );
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Modifier le titre, le statut (archivage) ou le dossier d une conversation' })
  @ApiOkResponse({
    description: 'Conversation mise à jour',
    type: ConversationListItemDto,
  })
  @ApiNotFoundResponse({
    description: 'Conversation introuvable ou n appartenant pas à l utilisateur',
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  async updateConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateConversationDto,
  ): Promise<ConversationListItemDto> {
    return this.conversationsService.updateConversation(
      { id: user.id, isPlatformAdmin: user.isPlatformAdmin },
      id,
      dto,
    );
  }
}
