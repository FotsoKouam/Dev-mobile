import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { existsSync, mkdirSync, writeFileSync, unlinkSync, readFileSync } from 'node:fs';
import { isAbsolute, normalize, resolve } from 'node:path';
import { StoredFile } from './stored-file.entity.js';

@Injectable()
export class StorageService {
  private readonly storageRoot: string;
  private readonly maxUploadMb: number;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(StoredFile)
    private readonly storedFiles: Repository<StoredFile>,
  ) {
    const rawPath = this.configService.get<string>('STORAGE_PATH') || './storage';
    this.storageRoot = resolve(process.cwd(), rawPath);

    const rawMaxMb = this.configService.get<string | number>('MAX_UPLOAD_MB');
    this.maxUploadMb = rawMaxMb ? Number(rawMaxMb) : 20;

    this.ensureDirectoryExists(this.storageRoot);
  }

  getStorageRoot(): string {
    return this.storageRoot;
  }

  getMaxUploadMb(): number {
    return this.maxUploadMb;
  }

  ensureDirectoryExists(dirPath: string): void {
    if (!existsSync(dirPath)) {
      mkdirSync(dirPath, { recursive: true });
    }
  }

  resolveSafePath(storageKey: string): string {
    if (!storageKey || storageKey.includes('..') || isAbsolute(storageKey)) {
      throw new BadRequestException('Chemin de stockage non autorisé');
    }
    const safePath = normalize(resolve(this.storageRoot, storageKey));
    if (!safePath.startsWith(this.storageRoot)) {
      throw new BadRequestException('Tentative d accès hors du dossier de stockage');
    }
    return safePath;
  }

  getAbsolutePath(storageKey: string): string {
    return this.resolveSafePath(storageKey);
  }

  async saveFile(storageKey: string, buffer: Buffer): Promise<string> {
    const maxBytes = this.maxUploadMb * 1024 * 1024;
    if (buffer.length > maxBytes) {
      throw new PayloadTooLargeException(
        `Le fichier dépasse la taille maximale autorisée de ${this.maxUploadMb} Mo`,
      );
    }

    const destinationPath = this.resolveSafePath(storageKey);
    await this.storedFiles.upsert({ storageKey, content: buffer }, ['storageKey']);
    this.ensureDirectoryExists(this.storageRoot);
    writeFileSync(destinationPath, buffer);
    return destinationPath;
  }

  getFilePath(storageKey: string): string {
    return this.resolveSafePath(storageKey);
  }

  async readFile(storageKey: string): Promise<Buffer> {
    const filePath = this.resolveSafePath(storageKey);
    if (existsSync(filePath)) return readFileSync(filePath);
    const stored = await this.storedFiles.findOneBy({ storageKey });
    if (!stored) {
      throw new NotFoundException(`Fichier introuvable sur le stockage : ${storageKey}`);
    }
    this.ensureDirectoryExists(this.storageRoot);
    writeFileSync(filePath, stored.content);
    return stored.content;
  }

  deleteFile(storageKey: string): void {
    try {
      const filePath = this.resolveSafePath(storageKey);
      if (existsSync(filePath)) {
        unlinkSync(filePath);
      }
    } catch {
      // Ignorer l'erreur si fichier déjà absent
    }
  }
}
