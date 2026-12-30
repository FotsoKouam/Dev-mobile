import { Logger } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequestTimingInterceptor, SLOW_REQUEST_MS } from './request-timing.interceptor.js';

const contextFor = (url: string) =>
  ({
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => ({ method: 'GET', url, route: { path: '/api/search' } }) }),
  }) as any;

describe('RequestTimingInterceptor', () => {
  afterEach(() => vi.useRealTimers());

  it('ne journalise pas une requête rapide', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    await lastValueFrom(new RequestTimingInterceptor().intercept(contextFor('/api/search?q=secret'), { handle: () => of('ok') }));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('journalise une requête lente, sans les paramètres de la requête', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValueOnce(0).mockReturnValueOnce(SLOW_REQUEST_MS + 50);
    await lastValueFrom(new RequestTimingInterceptor().intercept(contextFor('/api/search?q=secret'), { handle: () => of('ok') }));
    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0][0]);
    expect(message).toContain('GET /api/search');
    expect(message).not.toContain('secret');
    now.mockRestore();
    warn.mockRestore();
  });

  it('journalise aussi quand la requête échoue', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValueOnce(0).mockReturnValueOnce(SLOW_REQUEST_MS + 1);
    await expect(
      lastValueFrom(new RequestTimingInterceptor().intercept(contextFor('/x'), { handle: () => throwError(() => new Error('boom')) })),
    ).rejects.toThrow('boom');
    expect(warn).toHaveBeenCalledTimes(1);
    now.mockRestore();
    warn.mockRestore();
  });
});
