import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserDocumentsController } from './user-documents.controller.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

const user = { id: 'user-1' } as AuthenticatedUser;

describe('UserDocumentsController', () => {
  let controller: UserDocumentsController;
  let service: any;

  beforeEach(() => {
    service = {
      list: vi.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 20, total: 0 } }),
      manifest: vi.fn().mockResolvedValue({ items: [], generatedAt: '2026-12-29T00:00:00.000Z' }),
      download: vi.fn().mockResolvedValue({
        buffer: Buffer.from('pdf'),
        filename: 'cours.pdf',
        mimeType: 'application/pdf',
      }),
    };
    controller = new UserDocumentsController(service);
  });

  it('list transmet l utilisateur et les filtres au service', async () => {
    const query = { page: 1, limit: 20 };
    await controller.list(user, query);
    expect(service.list).toHaveBeenCalledWith(user, query);
  });

  it('manifest délègue au service', async () => {
    const res = await controller.manifest(user);
    expect(res.items).toEqual([]);
    expect(service.manifest).toHaveBeenCalledWith(user);
  });

  it('download envoie le fichier avec les bons en-têtes', async () => {
    const res: any = { setHeader: vi.fn(), send: vi.fn() };
    await controller.download(user, 'doc-1', res);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="cours.pdf"');
    expect(res.send).toHaveBeenCalledWith(Buffer.from('pdf'));
  });
});
