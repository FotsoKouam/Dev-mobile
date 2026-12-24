import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { FoldersService, DEFAULT_FOLDER_COLOR } from './folders.service.js';

describe('FoldersService', () => {
  let service: FoldersService;
  let foldersRepoMock: any;
  let conversationsRepoMock: any;
  let conversationsServiceMock: any;
  let queryBuilderMock: any;

  const student = { id: 'student-uuid-1', isPlatformAdmin: false };
  const ownFolder = () => ({
    id: 'folder-1',
    userId: student.id,
    name: 'Maths',
    description: null,
    color: '#001F3F',
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  });

  beforeEach(() => {
    queryBuilderMock = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([]),
    };
    foldersRepoMock = {
      find: vi.fn().mockResolvedValue([]),
      findOne: vi.fn(({ where }: any) =>
        Promise.resolve(where.id === 'folder-1' && where.userId === student.id ? ownFolder() : null),
      ),
      create: vi.fn((data) => ({ ...data })),
      save: vi.fn((data) =>
        Promise.resolve({
          ...data,
          id: data.id ?? 'folder-new',
          createdAt: data.createdAt ?? new Date(),
          updatedAt: new Date(),
        }),
      ),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    conversationsRepoMock = {
      createQueryBuilder: vi.fn(() => queryBuilderMock),
      update: vi.fn().mockResolvedValue({ affected: 2 }),
    };
    conversationsServiceMock = {
      assertNotAdmin: vi.fn().mockResolvedValue(undefined),
    };
    service = new FoldersService(foldersRepoMock, conversationsRepoMock, conversationsServiceMock);
  });

  describe('garde de rôle', () => {
    it.each([
      ['listFolders', () => service.listFolders(student)],
      ['createFolder', () => service.createFolder(student, { name: 'X' })],
      ['updateFolder', () => service.updateFolder(student, 'folder-1', { name: 'X' })],
      ['deleteFolder', () => service.deleteFolder(student, 'folder-1')],
    ])('%s : 403 pour platform_admin / school_admin', async (_name, call) => {
      conversationsServiceMock.assertNotAdmin.mockRejectedValue(
        new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
      );
      await expect(call()).rejects.toThrow(ForbiddenException);
      expect(foldersRepoMock.save).not.toHaveBeenCalled();
      expect(foldersRepoMock.delete).not.toHaveBeenCalled();
    });
  });

  describe('listFolders', () => {
    it('liste uniquement les dossiers de l utilisateur avec conversationCount', async () => {
      foldersRepoMock.find.mockResolvedValue([
        ownFolder(),
        { ...ownFolder(), id: 'folder-2', name: 'Bac' },
      ]);
      queryBuilderMock.getRawMany.mockResolvedValue([{ folderId: 'folder-1', count: '3' }]);

      const res = await service.listFolders(student);

      expect(foldersRepoMock.find).toHaveBeenCalledWith({
        where: { userId: student.id },
        order: { createdAt: 'ASC' },
      });
      expect(queryBuilderMock.where).toHaveBeenCalledWith('conversation.user_id = :userId', {
        userId: student.id,
      });
      expect(res.map((f) => [f.id, f.conversationCount])).toEqual([
        ['folder-1', 3],
        ['folder-2', 0],
      ]);
      expect(res[0]).not.toHaveProperty('userId');
    });

    it('sans dossier : aucune requête de comptage', async () => {
      expect(await service.listFolders(student)).toEqual([]);
      expect(conversationsRepoMock.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  describe('createFolder', () => {
    it('crée un dossier pour l utilisateur (nom nettoyé, couleur par défaut)', async () => {
      const res = await service.createFolder(student, { name: '  Révisions Bac  ', description: '  ' });

      expect(foldersRepoMock.create).toHaveBeenCalledWith({
        userId: student.id,
        name: 'Révisions Bac',
        description: null,
        color: DEFAULT_FOLDER_COLOR,
      });
      expect(res).toMatchObject({ id: 'folder-new', name: 'Révisions Bac', conversationCount: 0 });
    });

    it('garde la couleur et la description fournies', async () => {
      const res = await service.createFolder(student, {
        name: 'Bac',
        description: 'Annales',
        color: '#F59E0B',
      });
      expect(res).toMatchObject({ description: 'Annales', color: '#F59E0B' });
    });

    it('nom vide après nettoyage : 400', async () => {
      await expect(service.createFolder(student, { name: '   ' })).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateFolder', () => {
    it('modifie nom, description et couleur', async () => {
      queryBuilderMock.getRawMany.mockResolvedValue([{ folderId: 'folder-1', count: 2 }]);
      const res = await service.updateFolder(student, 'folder-1', {
        name: 'Algèbre',
        description: 'Matrices',
        color: '#15803D',
      });
      expect(res).toMatchObject({
        name: 'Algèbre',
        description: 'Matrices',
        color: '#15803D',
        conversationCount: 2,
      });
    });

    it('description null : effacée', async () => {
      foldersRepoMock.findOne.mockResolvedValue({ ...ownFolder(), description: 'Ancienne' });
      const res = await service.updateFolder(student, 'folder-1', { description: null });
      expect(res.description).toBeNull();
    });

    it('dossier d un autre utilisateur : 404', async () => {
      await expect(
        service.updateFolder(student, 'folder-other-user', { name: 'Piraté' }),
      ).rejects.toThrow(NotFoundException);
      expect(foldersRepoMock.findOne).toHaveBeenCalledWith({
        where: { id: 'folder-other-user', userId: student.id },
      });
      expect(foldersRepoMock.save).not.toHaveBeenCalled();
    });
  });

  describe('deleteFolder', () => {
    it('remet les conversations sans dossier puis supprime le dossier', async () => {
      await service.deleteFolder(student, 'folder-1');

      expect(conversationsRepoMock.update).toHaveBeenCalledWith(
        { userId: student.id, folderId: 'folder-1' },
        { folderId: null },
      );
      expect(foldersRepoMock.delete).toHaveBeenCalledWith({ id: 'folder-1', userId: student.id });
      const updateOrder = conversationsRepoMock.update.mock.invocationCallOrder[0];
      const deleteOrder = foldersRepoMock.delete.mock.invocationCallOrder[0];
      expect(updateOrder).toBeLessThan(deleteOrder);
    });

    it('dossier d un autre utilisateur : 404, rien n est modifié', async () => {
      await expect(service.deleteFolder(student, 'folder-other-user')).rejects.toThrow(
        NotFoundException,
      );
      expect(conversationsRepoMock.update).not.toHaveBeenCalled();
      expect(foldersRepoMock.delete).not.toHaveBeenCalled();
    });
  });
});
