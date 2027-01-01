import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportReason } from './answer-report.entity.js';
import { AnswerReportsService } from './answer-reports.service.js';

describe('AnswerReportsService', () => {
  const reports = { findOne: vi.fn(), create: vi.fn(), save: vi.fn(), delete: vi.fn() };
  const messages = { findOne: vi.fn() };
  const service = new AnswerReportsService(reports as any, messages as any, {} as any);
  const dto = { messageId: 'm1', reason: ReportReason.WRONG, comment: '  faux  ' };

  beforeEach(() => {
    vi.resetAllMocks();
    reports.create.mockImplementation((d) => ({ ...d }));
    reports.save.mockImplementation(async (d) => ({ id: 'r1', ...d }));
  });

  it('saves a report on an answer of the user own conversation', async () => {
    messages.findOne.mockResolvedValue({ conversation: { userId: 'u1' } });
    await expect(service.create('u1', dto)).resolves.toEqual({ id: 'r1', messageId: 'm1' });
    expect(reports.save).toHaveBeenCalledWith(expect.objectContaining({ comment: 'faux', userId: 'u1' }));
  });

  it('refuses a message of someone else', async () => {
    messages.findOne.mockResolvedValue({ conversation: { userId: 'other' } });
    await expect(service.create('u1', dto)).rejects.toThrow('Réponse introuvable.');
    expect(reports.save).not.toHaveBeenCalled();
  });

  it('only cancels the user own report', async () => {
    await service.cancel('u1', 'm1');
    expect(reports.delete).toHaveBeenCalledWith({ messageId: 'm1', userId: 'u1' });
  });

  it('refuses the list to a school admin without a school', async () => {
    reports.findOne.mockReset();
    const qb: any = { innerJoinAndSelect: () => qb };
    const s = new AnswerReportsService({ createQueryBuilder: () => qb } as any, {} as any, {} as any);
    await expect(s.list({ id: 'a' }, { page: 1, limit: 10 })).rejects.toThrow('Périmètre');
  });
});
