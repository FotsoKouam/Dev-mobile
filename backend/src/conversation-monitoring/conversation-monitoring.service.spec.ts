import { describe, expect, it, vi } from 'vitest';
import { ConversationMonitoringService } from './conversation-monitoring.service.js';

const builder = (result: Record<string, unknown>) => {
  const qb: any = {};
  for (const m of ['innerJoin', 'andWhere', 'where', 'select', 'addSelect', 'orderBy', 'skip', 'take', 'groupBy', 'setParameters']) {
    qb[m] = vi.fn().mockReturnValue(qb);
  }
  qb.getQuery = () => 'SELECT 1';
  qb.getParameters = () => ({});
  for (const [k, v] of Object.entries(result)) qb[k] = vi.fn().mockResolvedValue(v);
  return qb;
};

describe('ConversationMonitoringService', () => {
  it('returns counts without any message content', async () => {
    const conversation = {
      id: 'c1',
      title: 'question privee',
      status: 'active',
      user: { email: 'awa@isj.cm' },
    };
    const conversations = builder({ getManyAndCount: [[conversation], 1] });
    const messages = builder({
      getRawMany: [{ conversationId: 'c1', questions: '3', answers: '2', unanswered: '1' }],
      getRawOne: { questions: '3', answers: '2', unanswered: '1' },
    });
    const service = new ConversationMonitoringService(
      { createQueryBuilder: () => conversations } as any,
      { createQueryBuilder: () => messages } as any,
    );

    const result = await service.list({ id: 'a', isPlatformAdmin: true }, { page: 1, limit: 10 });

    expect(result.data[0]).toMatchObject({ questionCount: 3, unansweredCount: 1, failedCount: 1 });
    expect(JSON.stringify(result)).not.toContain('question privee');
  });

  it('refuses a school admin without a school', async () => {
    const service = new ConversationMonitoringService(
      { createQueryBuilder: () => builder({}) } as any,
      {} as any,
    );
    await expect(service.list({ id: 'a' }, { page: 1, limit: 10 })).rejects.toThrow('Périmètre');
  });
});
