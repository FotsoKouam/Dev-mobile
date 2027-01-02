import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { AnswerReportReason, AnswerReportStatus } from './answer-report.enums.js';
import { AnswerReportsService } from './answer-reports.service.js';

const admin = { id: 'admin', isPlatformAdmin: true } as any;
const schoolAdmin = { id: 'sa', isPlatformAdmin: false, schoolId: 'school-1' } as any;
const report = {
  id: 'r1',
  messageId: 'm1',
  reason: AnswerReportReason.WRONG,
  comment: null,
  status: AnswerReportStatus.OPEN,
  createdAt: new Date('2027-01-01T10:00:00Z'),
  user: { id: 'u1', firstName: 'Marie', lastName: 'Nguema', email: 'marie@example.com' },
  message: {
    conversationId: 'c1',
    content: 'Réponse [1].',
    createdAt: new Date('2027-01-01T09:00:00Z'),
    citations: [{ marker: 1, chunkId: 'k', documentId: 'd1', documentName: 'Cours.pdf', spaceName: 'ISI', pageNumber: 2 }],
  },
};

describe('AnswerReportsService', () => {
  let qb: any;
  let reports: any;
  let messages: any;
  let spaces: any;
  let service: AnswerReportsService;

  beforeEach(() => {
    qb = { getManyAndCount: vi.fn().mockResolvedValue([[report], 1]), getOne: vi.fn().mockResolvedValue(report) };
    for (const method of ['innerJoinAndSelect', 'andWhere', 'orderBy', 'skip', 'take']) qb[method] = vi.fn().mockReturnValue(qb);
    reports = { createQueryBuilder: vi.fn().mockReturnValue(qb), upsert: vi.fn(), delete: vi.fn(), update: vi.fn() };
    messages = { findOne: vi.fn().mockResolvedValue({ id: 'm1', content: 'Question ?' }) };
    spaces = { find: vi.fn().mockResolvedValue([]) };
    service = new AnswerReportsService(reports, messages, spaces);
  });

  it('enregistre un signalement, et le rouvre si la réponse est signalée de nouveau', async () => {
    await service.create('u1', { messageId: 'm1', reason: AnswerReportReason.OTHER, comment: '  ' });
    expect(messages.findOne).toHaveBeenCalledWith({
      where: { id: 'm1', role: 'assistant', conversation: { userId: 'u1' } },
    });
    expect(reports.upsert).toHaveBeenCalledWith(
      { messageId: 'm1', userId: 'u1', reason: 'other', comment: null, status: 'open' },
      ['messageId', 'userId'],
    );
  });

  it('refuse la réponse d un autre utilisateur', async () => {
    messages.findOne.mockResolvedValue(null);
    await expect(service.create('u2', { messageId: 'm1', reason: AnswerReportReason.WRONG })).rejects.toThrow(UnprocessableEntityException);
    expect(reports.upsert).not.toHaveBeenCalled();
  });

  it('cache le contenu quand la réponse vient d un espace personnel', async () => {
    spaces.find.mockResolvedValue([{ id: 'perso' }]);
    const personal = { ...report, message: { ...report.message, sources: [{ spaceId: 'perso' }] } };
    qb.getManyAndCount.mockResolvedValue([[personal], 1]);
    const { data } = await service.findAll({ page: 1, limit: 10 } as any, admin);
    expect(data[0]).toMatchObject({ question: null, answer: null, citations: [] });
  });

  it('n annule que son propre signalement', async () => {
    await service.cancel('u1', 'm1');
    expect(reports.delete).toHaveBeenCalledWith({ messageId: 'm1', userId: 'u1' });
  });

  it('affiche la question, la réponse et les documents cités', async () => {
    const page = await service.findAll({ page: 1, limit: 10 }, admin);
    expect(page.data[0]).toMatchObject({
      question: 'Question ?',
      answer: 'Réponse [1].',
      user: { name: 'Marie Nguema' },
      citations: [{ documentId: 'd1', documentName: 'Cours.pdf', spaceName: 'ISI', pageNumber: 2 }],
    });
  });

  it('limite un administrateur aux utilisateurs de son école', async () => {
    await service.findAll({ page: 1, limit: 10 }, schoolAdmin);
    expect(qb.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('scope.school_id'),
      expect.objectContaining({ scopedSchoolId: 'school-1' }),
    );
    await expect(service.findAll({ page: 1, limit: 10 }, { id: 'x' } as any)).rejects.toThrow(ForbiddenException);
  });

  it('change le statut, ou répond introuvable hors de son périmètre', async () => {
    const updated = await service.updateStatus('r1', AnswerReportStatus.RESOLVED, admin);
    expect(updated.status).toBe('resolved');
    qb.getOne.mockResolvedValue(null);
    await expect(service.updateStatus('r1', AnswerReportStatus.RESOLVED, admin)).rejects.toThrow(NotFoundException);
  });
});
