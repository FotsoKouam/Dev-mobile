import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Folder } from './folder.entity.js';
import { Conversation } from '../conversations/conversation.entity.js';
import {
  ConversationsService,
  type ConversationsUserContext,
} from '../conversations/conversations.service.js';
import { CreateFolderDto } from './dto/create-folder.dto.js';
import { UpdateFolderDto } from './dto/update-folder.dto.js';
import { FolderResponseDto } from './dto/folder-response.dto.js';

export const DEFAULT_FOLDER_COLOR = '#001F3F';

/**
 * Dossiers personnels de conversations. Chaque requête est filtrée par user_id :
 * le dossier d'un autre utilisateur est introuvable (404). Les rôles platform_admin
 * et school_admin sont refusés (403), comme pour le reste du chat.
 */
@Injectable()
export class FoldersService {
  constructor(
    @InjectRepository(Folder)
    private readonly foldersRepository: Repository<Folder>,
    @InjectRepository(Conversation)
    private readonly conversationsRepository: Repository<Conversation>,
    private readonly conversationsService: ConversationsService,
  ) {}

  async listFolders(user: ConversationsUserContext): Promise<FolderResponseDto[]> {
    await this.conversationsService.assertNotAdmin(user);

    const folders = await this.foldersRepository.find({
      where: { userId: user.id },
      order: { createdAt: 'ASC' },
    });
    const counts = await this.countConversations(
      user.id,
      folders.map((f) => f.id),
    );

    return folders.map((f) => this.toDto(f, counts.get(f.id) ?? 0));
  }

  async createFolder(
    user: ConversationsUserContext,
    dto: CreateFolderDto,
  ): Promise<FolderResponseDto> {
    await this.conversationsService.assertNotAdmin(user);

    const folder = this.foldersRepository.create({
      userId: user.id,
      name: this.cleanName(dto.name),
      description: this.cleanDescription(dto.description),
      color: dto.color ?? DEFAULT_FOLDER_COLOR,
    });
    const saved = await this.foldersRepository.save(folder);

    return this.toDto(saved, 0);
  }

  async updateFolder(
    user: ConversationsUserContext,
    folderId: string,
    dto: UpdateFolderDto,
  ): Promise<FolderResponseDto> {
    await this.conversationsService.assertNotAdmin(user);

    const folder = await this.findOwnedFolder(user.id, folderId);

    if (dto.name !== undefined) folder.name = this.cleanName(dto.name);
    if (dto.description !== undefined) folder.description = this.cleanDescription(dto.description);
    if (dto.color !== undefined) folder.color = dto.color;

    const saved = await this.foldersRepository.save(folder);
    const counts = await this.countConversations(user.id, [saved.id]);

    return this.toDto(saved, counts.get(saved.id) ?? 0);
  }

  /** Supprime le dossier ; ses conversations repassent sans dossier (elles ne sont pas supprimées). */
  async deleteFolder(user: ConversationsUserContext, folderId: string): Promise<void> {
    await this.conversationsService.assertNotAdmin(user);

    const folder = await this.findOwnedFolder(user.id, folderId);

    await this.conversationsRepository.update(
      { userId: user.id, folderId: folder.id },
      { folderId: null },
    );
    await this.foldersRepository.delete({ id: folder.id, userId: user.id });
  }

  private async findOwnedFolder(userId: string, folderId: string): Promise<Folder> {
    const folder = await this.foldersRepository.findOne({
      where: { id: folderId, userId },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable.');
    }
    return folder;
  }

  private async countConversations(
    userId: string,
    folderIds: string[],
  ): Promise<Map<string, number>> {
    if (folderIds.length === 0) return new Map();

    const rows = await this.conversationsRepository
      .createQueryBuilder('conversation')
      .select('conversation.folder_id', 'folderId')
      .addSelect('COUNT(*)', 'count')
      .where('conversation.user_id = :userId', { userId })
      .andWhere('conversation.folder_id IN (:...folderIds)', { folderIds })
      .groupBy('conversation.folder_id')
      .getRawMany<{ folderId: string; count: string | number }>();

    return new Map(rows.map((r) => [r.folderId, Number(r.count)]));
  }

  private cleanName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new BadRequestException('Le nom du dossier est obligatoire.');
    }
    return trimmed;
  }

  private cleanDescription(description: string | null | undefined): string | null {
    return description?.trim() || null;
  }

  private toDto(folder: Folder, conversationCount: number): FolderResponseDto {
    return {
      id: folder.id,
      name: folder.name,
      description: folder.description ?? null,
      color: folder.color,
      conversationCount,
      createdAt: folder.createdAt,
      updatedAt: folder.updatedAt,
    };
  }
}
