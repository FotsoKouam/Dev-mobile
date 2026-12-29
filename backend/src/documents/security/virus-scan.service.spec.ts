import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { VirusScanService } from './virus-scan.service.js';

const config = (values: Record<string, string>) => ({ get: (key: string) => values[key] }) as any;
const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';

describe('VirusScanService', () => {
  it('accepte un fichier normal quand ClamAV n’est pas configuré', async () => {
    const service = new VirusScanService(config({}));
    expect(service.isClamAvEnabled()).toBe(false);
    await expect(service.assertClean(Buffer.from('cours de maths'), 'cours.pdf')).resolves.toBeUndefined();
  });

  it('refuse la chaîne de test EICAR (422)', async () => {
    const service = new VirusScanService(config({}));
    await expect(service.assertClean(Buffer.from(`xx${EICAR}xx`), 'eicar.txt')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('refuse l’import (503) si ClamAV est configuré mais injoignable', async () => {
    const service = new VirusScanService(config({ CLAMAV_HOST: '127.0.0.1', CLAMAV_PORT: '1' }));
    expect(service.isClamAvEnabled()).toBe(true);
    await expect(service.assertClean(Buffer.from('ok'), 'a.pdf')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('reconnaît la réponse « FOUND » de ClamAV', () => {
    expect(VirusScanService.isInfected('stream: Win.Test.EICAR_HDB-1 FOUND')).toBe(true);
    expect(VirusScanService.isInfected('stream: OK')).toBe(false);
  });

  it('découpe le fichier en blocs précédés de leur taille, avec un bloc final vide', () => {
    const frames = VirusScanService.frameForInstream(Buffer.alloc(70_000, 1));
    expect(frames).toHaveLength(5);
    expect(frames[0].readUInt32BE(0)).toBe(65_536);
    expect(frames[2].readUInt32BE(0)).toBe(70_000 - 65_536);
    expect(frames[4].readUInt32BE(0)).toBe(0);
  });
});
