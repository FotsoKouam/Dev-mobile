import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('répond ok quand la base répond', async () => {
    const dataSource = { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const result = await new HealthController(dataSource as any).ready();
    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    expect(result.status).toBe('ok');
    expect(result.database).toBe('up');
    expect(result.databaseLatencyMs).toBeGreaterThanOrEqual(0);
  });

  it('répond 503 quand la base est injoignable, sans exposer l’erreur technique', async () => {
    const dataSource = { query: vi.fn().mockRejectedValue(new Error('password authentication failed')) };
    const promise = new HealthController(dataSource as any).ready();
    await expect(promise).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(promise).rejects.not.toThrow(/password/);
  });
});
