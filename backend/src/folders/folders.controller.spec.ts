import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { FoldersController } from './folders.controller.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

describe('FoldersController', () => {
  let controller: FoldersController;
  let foldersServiceMock: any;

  const student = { id: 'student-uuid-1', isPlatformAdmin: false } as AuthenticatedUser;
  const admin = { id: 'admin-uuid-1', isPlatformAdmin: true } as AuthenticatedUser;
  const folder = {
    id: 'folder-1',
    name: 'Maths',
    description: null,
    color: '#001F3F',
    conversationCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    foldersServiceMock = {
      listFolders: vi.fn().mockResolvedValue([folder]),
      createFolder: vi.fn().mockResolvedValue(folder),
      updateFolder: vi.fn().mockResolvedValue({ ...folder, name: 'Algèbre' }),
      deleteFolder: vi.fn().mockResolvedValue(undefined),
    };
    controller = new FoldersController(foldersServiceMock);
  });

  it('GET : transmet le contexte utilisateur', async () => {
    expect(await controller.listFolders(student)).toEqual([folder]);
    expect(foldersServiceMock.listFolders).toHaveBeenCalledWith({
      id: student.id,
      isPlatformAdmin: false,
    });
  });

  it('POST : crée le dossier', async () => {
    await controller.createFolder(student, { name: 'Maths' });
    expect(foldersServiceMock.createFolder).toHaveBeenCalledWith(
      { id: student.id, isPlatformAdmin: false },
      { name: 'Maths' },
    );
  });

  it('PATCH : modifie le dossier', async () => {
    const res = await controller.updateFolder(student, 'folder-1', { name: 'Algèbre' });
    expect(res.name).toBe('Algèbre');
    expect(foldersServiceMock.updateFolder).toHaveBeenCalledWith(
      { id: student.id, isPlatformAdmin: false },
      'folder-1',
      { name: 'Algèbre' },
    );
  });

  it('DELETE : supprime le dossier', async () => {
    await expect(controller.deleteFolder(student, 'folder-1')).resolves.toBeUndefined();
    expect(foldersServiceMock.deleteFolder).toHaveBeenCalledWith(
      { id: student.id, isPlatformAdmin: false },
      'folder-1',
    );
  });

  it('propage le 403 des administrateurs', async () => {
    foldersServiceMock.listFolders.mockRejectedValue(new ForbiddenException());
    await expect(controller.listFolders(admin)).rejects.toThrow(ForbiddenException);
  });

  it('propage le 404 d un dossier d un autre utilisateur', async () => {
    foldersServiceMock.deleteFolder.mockRejectedValue(new NotFoundException('Dossier introuvable.'));
    await expect(controller.deleteFolder(student, 'folder-x')).rejects.toThrow(NotFoundException);
  });
});
