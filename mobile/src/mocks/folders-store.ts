// Magasin en mémoire des dossiers (mock) : la création de dossier n'existe pas côté backend.
import { useSyncExternalStore } from 'react';
import type { Folder } from '../types/chat';
import { mockFolders } from './conversations';

let folders: Folder[] = [...mockFolders];
const listeners = new Set<() => void>();

export function addFolder(input: { name: string; description?: string; color: string }): Folder {
  const folder: Folder = {
    id: `f-${Date.now().toString(36)}`,
    name: input.name,
    description: input.description,
    color: input.color,
    conversationCount: 0,
  };
  folders = [...folders, folder];
  listeners.forEach((l) => l());
  return folder;
}

export function resetFolders() {
  folders = [...mockFolders];
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useFolders(): Folder[] {
  return useSyncExternalStore(subscribe, () => folders, () => folders);
}
