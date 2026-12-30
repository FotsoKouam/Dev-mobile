import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { UserDocumentsService } from './user-documents.service.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

const user = { id: 'user-1' } as AuthenticatedUser;

function makeDocument(overrides: Record<string, unknown> = {}) {
  return {
    id: 'doc-1',
    name: 'Cours_Graphes.pdf',
    fileType: 'pdf',
    spaceId: 'sp-1',
    space: { name: 'Graphes' },
    updatedAt: new Date('2026-12-01T10:00:00Z'),
    currentVersion: {
      id: 'ver-1',
      versionNumber: 2,
      storageKey: 'k/ver-1.pdf',
      originalFilename: 'Cours Graphes (v2).pdf',
      mimeType: 'application/pdf',
      sizeBytes: '2048',
      checksumSha256: 'abc',
    },
    ...overrides,
  };
}

describe('UserDocumentsService', () => {
  let service: UserDocumentsService;
  let qb: any;
  let spaceAccess: any;
  let storage: any;

  beforeEach(() => {
    qb = {
      innerJoinAndSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[makeDocument()], 1]),
      getMany: vi.fn().mockResolvedValue([makeDocument()]),
      getOne: vi.fn().mockResolvedValue(makeDocument()),
    };
    const repo = { createQueryBuilder: vi.fn().mockReturnValue(qb) };
    spaceAccess = { getAccessibleSpaceIds: vi.fn().mockResolvedValue(['sp-1']) };
    storage = { readFile: vi.fn().mockReturnValue(Buffer.from('pdf')) };
    service = new UserDocumentsService(repo as any, spaceAccess, storage);
  });

  it('list renvoie les documents autorisés avec la taille en nombre', async () => {
    const res = await service.list(user, { page: 1, limit: 20 });
    expect(res.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expect(res.data[0]).toMatchObject({ id: 'doc-1', spaceName: 'Graphes', sizeBytes: 2048, versionNumber: 2 });
    expect(spaceAccess.getAccessibleSpaceIds).toHaveBeenCalledWith({ id: 'user-1', isPlatformAdmin: false });
  });

  it('list applique les filtres espace et recherche', async () => {
    await service.list(user, { page: 2, limit: 10, spaceId: 'sp-1', search: 'graph' });
    expect(qb.andWhere).toHaveBeenCalledWith('document.spaceId = :spaceId', { spaceId: 'sp-1' });
    expect(qb.andWhere).toHaveBeenCalledWith('document.name ILIKE :search', { search: '%graph%' });
    expect(qb.skip).toHaveBeenCalledWith(10);
  });

  it('list renvoie une liste vide sans interroger la base si aucun espace accessible', async () => {
    spaceAccess.getAccessibleSpaceIds.mockResolvedValue([]);
    const res = await service.list(user, { page: 1, limit: 20 });
    expect(res.data).toEqual([]);
    expect(qb.getManyAndCount).not.toHaveBeenCalled();
  });

  it('manifest renvoie une liste légère', async () => {
    const res = await service.manifest(user);
    expect(res.items).toEqual([
      { id: 'doc-1', versionId: 'ver-1', versionNumber: 2, sizeBytes: 2048, checksumSha256: 'abc' },
    ]);
    expect(typeof res.generatedAt).toBe('string');
  });

  it('download renvoie le fichier avec un nom nettoyé', async () => {
    const file = await service.download(user, 'doc-1');
    expect(storage.readFile).toHaveBeenCalledWith('k/ver-1.pdf');
    expect(file.filename).toBe('Cours Graphes _v2_.pdf');
    expect(file.mimeType).toBe('application/pdf');
  });

  it('download répond 404 si le document est hors des espaces autorisés', async () => {
    qb.getOne.mockResolvedValue(null);
    await expect(service.download(user, 'doc-x')).rejects.toBeInstanceOf(NotFoundException);
    expect(storage.readFile).not.toHaveBeenCalled();
  });
});
