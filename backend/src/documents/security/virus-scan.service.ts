import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'node:net';

/** Chaîne de test standard (EICAR) : inoffensive, mais tous les antivirus la détectent. */
const EICAR_SIGNATURE = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';

const CHUNK_SIZE = 64 * 1024;
const SCAN_TIMEOUT_MS = 15_000;

/**
 * Analyse antivirus d'un fichier avant son enregistrement.
 *
 * - Contrôle intégré, toujours actif : détection de la chaîne de test EICAR.
 * - Contrôle ClamAV, actif si `CLAMAV_HOST` est défini (protocole INSTREAM, port 3310 par défaut).
 *   Si ClamAV est configuré mais injoignable, l'import est refusé (503) : on ne laisse
 *   jamais passer un fichier non analysé quand l'analyse est demandée.
 */
@Injectable()
export class VirusScanService {
  private readonly logger = new Logger(VirusScanService.name);
  private readonly host?: string;
  private readonly port: number;

  constructor(private readonly configService: ConfigService) {
    this.host = this.configService.get<string>('CLAMAV_HOST') || undefined;
    this.port = Number(this.configService.get<string | number>('CLAMAV_PORT') || 3310);
  }

  isClamAvEnabled(): boolean {
    return !!this.host;
  }

  /** Lève une erreur si le fichier est infecté ou si l'analyse demandée n'a pas pu avoir lieu. */
  async assertClean(buffer: Buffer, filename: string): Promise<void> {
    if (buffer.includes(EICAR_SIGNATURE)) {
      this.logger.warn(`Fichier refusé (signature de test antivirus) : ${filename}`);
      throw new UnprocessableEntityException(
        'Le fichier a été refusé : il contient une signature de virus.',
      );
    }
    if (!this.host) return;

    let verdict: string;
    try {
      verdict = await this.scanWithClamAv(buffer);
    } catch (error) {
      this.logger.error(`ClamAV injoignable : ${(error as Error).message}`);
      throw new ServiceUnavailableException(
        "L'analyse antivirus est indisponible. Réessayez plus tard.",
      );
    }
    if (VirusScanService.isInfected(verdict)) {
      this.logger.warn(`Fichier refusé par ClamAV (${verdict}) : ${filename}`);
      throw new UnprocessableEntityException(
        'Le fichier a été refusé : il contient une signature de virus.',
      );
    }
    if (!verdict.endsWith('OK')) {
      this.logger.error(`Réponse ClamAV inattendue : ${verdict}`);
      throw new ServiceUnavailableException(
        "L'analyse antivirus est indisponible. Réessayez plus tard.",
      );
    }
  }

  /** Réponse ClamAV : « stream: OK » ou « stream: <nom> FOUND ». */
  static isInfected(verdict: string): boolean {
    return verdict.trim().endsWith('FOUND');
  }

  /** Découpe en blocs précédés de leur taille (4 octets), terminés par un bloc vide. */
  static frameForInstream(buffer: Buffer): Buffer[] {
    const frames: Buffer[] = [];
    for (let offset = 0; offset < buffer.length; offset += CHUNK_SIZE) {
      const chunk = buffer.subarray(offset, offset + CHUNK_SIZE);
      const size = Buffer.alloc(4);
      size.writeUInt32BE(chunk.length);
      frames.push(size, chunk);
    }
    frames.push(Buffer.alloc(4));
    return frames;
  }

  private scanWithClamAv(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = new Socket();
      let answer = '';
      socket.setTimeout(SCAN_TIMEOUT_MS, () => socket.destroy(new Error('délai dépassé')));
      socket.on('data', (data) => {
        answer += data.toString('utf8');
      });
      socket.on('error', reject);
      socket.on('close', () => (answer ? resolve(answer.replace(/\0/g, '').trim()) : reject(new Error('aucune réponse'))));
      socket.connect(this.port, this.host as string, () => {
        socket.write('zINSTREAM\0');
        for (const frame of VirusScanService.frameForInstream(buffer)) socket.write(frame);
      });
    });
  }
}
