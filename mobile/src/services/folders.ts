import type { Folder } from '../types/chat';
import { apiRequest } from './http';

// Forme renvoyée par le backend (voir backend/src/folders/dto).
interface FolderDto {
  id: string;
  name: string;
  description: string | null;
  color: string;
  conversationCount: number;
}

export function toFolder(dto: FolderDto): Folder {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description ?? undefined,
    color: dto.color,
    conversationCount: dto.conversationCount,
  };
}

/** GET /api/folders → 200 (dossiers de l'utilisateur, avec conversationCount) */
export async function listFolders(): Promise<Folder[]> {
  const dto = await apiRequest<FolderDto[]>('/api/folders');
  return dto.map(toFolder);
}

/** POST /api/folders { name, description?, color } → 201 */
export async function createFolder(input: { name: string; description?: string; color: string }): Promise<Folder> {
  const dto = await apiRequest<FolderDto>('/api/folders', {
    method: 'POST',
    body: input.description ? input : { name: input.name, color: input.color },
  });
  return toFolder(dto);
}
