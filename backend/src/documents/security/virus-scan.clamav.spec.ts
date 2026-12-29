import { createServer, type Server } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { VirusScanService } from './virus-scan.service.js';

/** Faux serveur ClamAV : lit le flux INSTREAM jusqu'au bloc vide puis renvoie `reply`. */
function startFakeClamAv(reply: string): Promise<{ server: Server; port: number; received: () => Buffer }> {
  return new Promise((resolve) => {
    let payload = Buffer.alloc(0);
    const server = createServer((socket) => {
      let data = Buffer.alloc(0);
      socket.on('data', (chunk) => {
        data = Buffer.concat([data, chunk]);
        const header = 'zINSTREAM\0'.length;
        let offset = header;
        const body: Buffer[] = [];
        while (data.length >= offset + 4) {
          const size = data.readUInt32BE(offset);
          if (size === 0) {
            payload = Buffer.concat(body);
            socket.end(reply);
            return;
          }
          if (data.length < offset + 4 + size) return;
          body.push(data.subarray(offset + 4, offset + 4 + size));
          offset += 4 + size;
        }
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as { port: number };
      resolve({ server, port: address.port, received: () => payload });
    });
  });
}

const config = (port: number) =>
  ({ get: (key: string) => ({ CLAMAV_HOST: '127.0.0.1', CLAMAV_PORT: String(port) })[key] }) as any;

describe('VirusScanService avec un serveur ClamAV simulé', () => {
  let server: Server | undefined;
  afterEach(() => server?.close());

  it('envoie tout le fichier et accepte la réponse OK', async () => {
    const fake = await startFakeClamAv('stream: OK\0');
    server = fake.server;
    const file = Buffer.alloc(150_000, 7);
    await new VirusScanService(config(fake.port)).assertClean(file, 'gros.pdf');
    expect(fake.received().equals(file)).toBe(true);
  });

  it('refuse un fichier signalé FOUND (422)', async () => {
    const fake = await startFakeClamAv('stream: Win.Test.EICAR_HDB-1 FOUND\0');
    server = fake.server;
    await expect(new VirusScanService(config(fake.port)).assertClean(Buffer.from('x'), 'a.pdf')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('refuse (503) une réponse inattendue plutôt que d’accepter le fichier', async () => {
    const fake = await startFakeClamAv('stream: INSTREAM size limit exceeded. ERROR\0');
    server = fake.server;
    await expect(new VirusScanService(config(fake.port)).assertClean(Buffer.from('x'), 'a.pdf')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
