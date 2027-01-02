import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { ActivityService } from './activity.service.js';

const admin = { id: 'admin', isPlatformAdmin: true } as any;
const schoolAdmin = { id: 'sa', isPlatformAdmin: false, schoolId: 'school-1' } as any;
const date = new Date('2027-01-01T10:00:00Z');

function builder(results: Record<string, unknown>) {
  const qb: any = {};
  for (const method of ['select', 'addSelect', 'innerJoin', 'innerJoinAndSelect', 'where', 'andWhere', 'groupBy', 'orderBy', 'skip', 'take']) {
    qb[method] = vi.fn().mockReturnValue(qb);
  }
  for (const [method, value] of Object.entries(results)) qb[method] = vi.fn().mockResolvedValue(value);
  return qb;
}

describe('ActivityService', () => {
  let messagesQb: any;
  let conversationsQb: any;
  let documentsQb: any;
  let service: ActivityService;

  beforeEach(() => {
    const today = new Date().toISOString().slice(0, 10);
    messagesQb = builder({
      getRawOne: { questions: '5', answers: '4', unanswered: '1', activeUsers: '2' },
      getRawMany: [{ date: today, questions: '5', id: 'c1', unanswered: '1' }],
    });
    conversationsQb = builder({
      getManyAndCount: [
        [
          { id: 'c1', title: 'Secret', createdAt: date, updatedAt: date, user: { id: 'u1', firstName: 'Marie', lastName: 'N', email: 'm@x' } },
          { id: 'c2', title: 'Vide', createdAt: date, updatedAt: date, user: { id: 'u1', firstName: 'Marie', lastName: 'N', email: 'm@x' } },
        ],
        2,
      ],
    });
    documentsQb = builder({
      getRawMany: [{ status: 'ocr', count: '2' }, { status: 'error', count: '1' }],
      getManyAndCount: [[{ id: 'd1', name: 'A.pdf', status: 'error', errorMessage: 'Échec', space: { name: 'ISI' }, updatedAt: date }], 1],
    });
    const repository = (qb: any) => ({ createQueryBuilder: vi.fn().mockReturnValue(qb) }) as any;
    service = new ActivityService(repository(conversationsQb), repository(messagesQb), repository(documentsQb));
  });

  it('compte les questions et remplit les jours sans question', async () => {
    const summary = await service.getSummary(7, admin);
    expect(summary).toMatchObject({ questions: 5, answers: 4, unanswered: 1, activeUsers: 2, processing: 2, errors: 1 });
    expect(summary.daily.map((day) => day.questions)).toEqual([0, 0, 0, 0, 0, 0, 5]);
  });

  it('ne renvoie ni le titre ni le contenu des conversations', async () => {
    const page = await service.getConversations({ page: 1, limit: 10 }, admin);
    expect(page.data.map((row) => [row.questions, row.unanswered])).toEqual([[5, 1], [0, 0]]);
    expect(JSON.stringify(page)).not.toContain('Secret');
  });

  it('liste les documents en traitement ou en erreur', async () => {
    const page = await service.getProcessing({ page: 1, limit: 10 }, admin);
    expect(page.data[0]).toMatchObject({ name: 'A.pdf', errorMessage: 'Échec', spaceName: 'ISI' });
  });

  it('limite un administrateur à son école', async () => {
    await service.getProcessing({ page: 1, limit: 10 }, schoolAdmin);
    expect(documentsQb.andWhere).toHaveBeenCalledWith('space.schoolId = :schoolId', { schoolId: 'school-1' });
    await service.getConversations({ page: 1, limit: 10 }, schoolAdmin);
    expect(conversationsQb.andWhere).toHaveBeenCalledWith(expect.stringContaining('scope.school_id'), expect.anything());
    await expect(service.getProcessing({ page: 1, limit: 10 }, { id: 'x' } as any)).rejects.toThrow(ForbiddenException);
  });
});
