import { BadRequestException } from '@nestjs/common';
import { AssignmentHistoryService } from './assignment-history.service.js';
import { AssignmentEventAction } from './enums/assignment-event-action.enum.js';

describe('AssignmentHistoryService', () => {
  const events = { find: vi.fn(), insert: vi.fn() };
  const assignments = { find: vi.fn() };
  const service = new AssignmentHistoryService(events as any, assignments as any);
  const assignment = {
    id: 'a1',
    role: { code: 'staff', name: 'Personnel' },
    school: { name: 'IUSJC' },
    program: { name: 'ISI' },
    createdAt: new Date('2026-10-01'),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    assignments.find.mockResolvedValue([assignment]);
    events.find.mockResolvedValue([]);
  });

  it('exige une affectation ou un utilisateur', async () => {
    await expect(service.find({})).rejects.toThrow(BadRequestException);
  });

  it('reconstitue la création des affectations antérieures au suivi', async () => {
    const [created] = await service.find({ assignmentId: 'a1' });
    expect(created).toMatchObject({ action: 'created', schoolName: 'IUSJC', programName: 'ISI', actorName: null });
  });

  it('renvoie les changements du plus récent au plus ancien avec leur auteur', async () => {
    events.find.mockResolvedValue([
      {
        id: 'e1',
        assignmentId: 'a1',
        action: AssignmentEventAction.DEACTIVATED,
        schoolName: 'IUSJC',
        programName: 'ISI',
        actor: { firstName: 'Anne', lastName: 'Tchinda' },
        createdAt: new Date('2026-12-01'),
      },
    ]);
    const history = await service.find({ userId: 'u1' });
    expect(history.map(({ action }) => action)).toEqual(['deactivated', 'created']);
    expect(history[0].actorName).toBe('Anne Tchinda');
  });

  it('enregistre le lieu de l’affectation au moment du changement', async () => {
    await service.record({ id: 'a1', school: { name: 'IUSJC' }, program: null } as any, AssignmentEventAction.UPDATED, 'u9');
    expect(events.insert).toHaveBeenCalledWith({
      assignmentId: 'a1',
      actorId: 'u9',
      action: 'updated',
      schoolName: 'IUSJC',
      programName: null,
    });
  });
});
