import { describe, expect, it, vi } from 'vitest';
import { firstValueFrom, of, throwError } from 'rxjs';
import { actionOf, AuditTrailInterceptor, targetOf } from './audit-trail.interceptor.js';

function setup(request: Record<string, unknown>, permissions: string[] | undefined) {
  const repository = { create: vi.fn((entry) => entry), save: vi.fn().mockResolvedValue({}) };
  const reflector = { getAllAndOverride: vi.fn().mockReturnValue(permissions) };
  const context = {
    getType: () => 'http',
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ headers: {}, user: { id: 'admin' }, ...request }) }),
  };
  const interceptor = new AuditTrailInterceptor(reflector as any, repository as any);
  return { repository, run: (result$: any) => firstValueFrom(interceptor.intercept(context as any, { handle: () => result$ })) };
}

const update = { method: 'PATCH', route: { path: '/api/users/:id' }, params: { id: 'u1' }, body: { status: 'suspended' } };

describe('AuditTrailInterceptor', () => {
  it('note qui a fait quoi après une action d administration', async () => {
    const { repository, run } = setup(update, ['manage_users']);
    expect(await run(of({ id: 'u1' }))).toEqual({ id: 'u1' });
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ actorUserId: 'admin', action: 'users_update', target: 'u1 · status' }),
    );
  });

  it('ne note ni les lectures, ni les routes sans droit particulier', async () => {
    const read = setup({ method: 'GET', route: { path: '/api/users' } }, ['manage_users']);
    await read.run(of([]));
    const open = setup({ method: 'POST', route: { path: '/api/conversations' } }, undefined);
    await open.run(of({}));
    expect(read.repository.save).not.toHaveBeenCalled();
    expect(open.repository.save).not.toHaveBeenCalled();
  });

  it('ne note pas une action refusée', async () => {
    const { repository, run } = setup(update, ['manage_users']);
    await expect(run(throwError(() => new Error('refus')))).rejects.toThrow('refus');
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('nomme l action et la cible sans copier les valeurs', () => {
    expect(actionOf({ method: 'DELETE', route: { path: '/api/spaces/:id/members/:userId' } })).toBe('members_delete');
    expect(targetOf({ params: {}, body: { email: 'a@b.cm' } }, { id: 'u2' })).toBe('u2 · email');
  });
});
