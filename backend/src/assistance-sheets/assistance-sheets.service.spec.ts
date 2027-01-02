import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AssistanceSheetsService } from './assistance-sheets.service.js';
import { AssistanceSheetStatus } from './assistance-sheet.enums.js';

const admin = { id: 'admin', isPlatformAdmin: true } as any;
const schoolAdmin = { id: 'sa', isPlatformAdmin: false, schoolId: 'school-1' } as any;
const student = { id: 'student' } as any;
const makeSheet = (extra: Record<string, unknown> = {}) => ({
  id: 'sheet-1',
  code: 'PROJ-A12',
  name: 'Vidéoprojecteur',
  location: null,
  description: null,
  spaceId: 'space-1',
  space: { name: 'ISI', school: { id: 'school-1', name: 'Saint Jean' } },
  steps: [{ title: 'Lampe', instruction: 'Ouvrir', warning: 'Chaud', documentId: 'doc-1', pageNumber: 3, excerpt: 'x' }],
  status: AssistanceSheetStatus.ACTIVE,
  createdAt: new Date('2027-01-01T00:00:00Z'),
  updatedAt: new Date('2027-01-01T00:00:00Z'),
  ...extra,
});

describe('AssistanceSheetsService', () => {
  let service: AssistanceSheetsService;
  let qb: any;
  let sheets: any;
  let spaces: any;
  let documents: any;
  let access: any;
  const dto = { code: 'PROJ-A12', name: ' Vidéoprojecteur ', spaceId: 'space-1', steps: [{ title: 'Lampe', instruction: 'Ouvrir' }] };

  beforeEach(() => {
    qb = { getOne: vi.fn().mockResolvedValue(makeSheet()), getManyAndCount: vi.fn().mockResolvedValue([[makeSheet()], 1]) };
    for (const m of ['innerJoinAndSelect', 'leftJoinAndSelect', 'andWhere', 'orderBy', 'skip', 'take']) qb[m] = vi.fn().mockReturnValue(qb);
    sheets = {
      createQueryBuilder: vi.fn().mockReturnValue(qb),
      findOne: vi.fn().mockResolvedValue(null),
      create: vi.fn((x) => x),
      save: vi.fn(async (x) => ({ id: 'sheet-1', ...x })),
      update: vi.fn(),
    };
    spaces = { findOne: vi.fn().mockResolvedValue({ id: 'space-1', schoolId: 'school-1' }) };
    documents = { count: vi.fn().mockResolvedValue(1), find: vi.fn().mockResolvedValue([{ id: 'doc-1', name: 'Guide.pdf' }]) };
    access = { getAccessibleSpaceIds: vi.fn().mockResolvedValue(['space-1']) };
    service = new AssistanceSheetsService(sheets, spaces, documents, access);
  });

  it('crée une fiche et renvoie le texte du QR code', async () => {
    const res = await service.create(dto, admin);
    expect(sheets.save).toHaveBeenCalledWith(expect.objectContaining({ code: 'PROJ-A12', name: 'Vidéoprojecteur' }));
    expect(res.qrContent).toBe('CAMPUSIA-AR:PROJ-A12');
  });

  it('refuse un code déjà utilisé', async () => {
    sheets.findOne.mockResolvedValue(makeSheet());
    await expect(service.create(dto, admin)).rejects.toThrow(ConflictException);
  });

  it('refuse une preuve qui vient d un autre espace', async () => {
    documents.count.mockResolvedValue(0);
    const steps = [{ title: 'a', instruction: 'b', documentId: 'doc-9' }];
    await expect(service.create({ ...dto, steps }, admin)).rejects.toThrow(BadRequestException);
    expect(sheets.save).not.toHaveBeenCalled();
  });

  it('limite l administrateur d école à son école', async () => {
    await service.findAll({ page: 1, limit: 10 }, schoolAdmin);
    expect(qb.andWhere).toHaveBeenCalledWith('space.schoolId = :scopedSchoolId', { scopedSchoolId: 'school-1' });
    spaces.findOne.mockResolvedValue({ id: 'space-2', schoolId: 'school-2' });
    await expect(service.create(dto, schoolAdmin)).rejects.toThrow(NotFoundException);
    await expect(service.findAll({ page: 1, limit: 10 }, { id: 'x' } as any)).rejects.toThrow(ForbiddenException);
  });

  it('vérifie de nouveau les preuves quand la fiche change d espace', async () => {
    documents.count.mockResolvedValue(0);
    await expect(service.update('sheet-1', { spaceId: 'space-2' }, admin)).rejects.toThrow(BadRequestException);
    expect(sheets.update).not.toHaveBeenCalled();
  });

  it('mobile : renvoie la fiche avec sa preuve', async () => {
    sheets.findOne.mockResolvedValue(makeSheet());
    const res = await service.findForUser('proj-a12', student);
    expect(access.getAccessibleSpaceIds).toHaveBeenCalledWith({ id: 'student', isPlatformAdmin: false });
    expect(sheets.findOne.mock.calls[0][0].where).toMatchObject({ code: 'PROJ-A12', status: 'active' });
    expect(res.steps[0]).toEqual({
      title: 'Lampe',
      instruction: 'Ouvrir',
      warning: 'Chaud',
      proof: { documentId: 'doc-1', documentName: 'Guide.pdf', page: 3, excerpt: 'x' },
    });
  });

  it('mobile : garde l étape sans preuve si le document n est plus lisible', async () => {
    sheets.findOne.mockResolvedValue(makeSheet());
    documents.find.mockResolvedValue([]);
    expect((await service.findForUser('PROJ-A12', student)).steps[0].proof).toBeNull();
  });

  it('mobile : 404 sans accès à l espace, sans interroger les fiches', async () => {
    access.getAccessibleSpaceIds.mockResolvedValue([]);
    await expect(service.findForUser('PROJ-A12', student)).rejects.toThrow(NotFoundException);
    expect(sheets.findOne).not.toHaveBeenCalled();
  });
});
