// Données simulées — les dossiers n'existent pas encore côté backend.
import { palette } from '../theme/campus';
import type { ConversationSummary, Folder } from '../types/chat';

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();

export const mockFolders: Folder[] = [
  { id: 'f-math', name: 'Math', color: palette.navy, conversationCount: 4 },
  {
    id: 'f-bac',
    name: 'Révisions Bac S 2025',
    description: 'Fiches de synthèse et annales corrigées',
    color: palette.accent,
    conversationCount: 3,
  },
];

export const mockConversations: ConversationSummary[] = [
  {
    id: 'c-1',
    title: 'Cours de maths – dérivée d’une fonction',
    subtitle: 'Maths Terminale S',
    updatedAt: daysAgo(0),
    folderId: 'f-math',
  },
  {
    id: 'c-2',
    title: 'Exercices sur les matrices',
    subtitle: 'Maths Terminale S',
    updatedAt: daysAgo(1),
  },
  { id: 'c-3', title: 'Projet de stage', subtitle: 'Vie étudiante', updatedAt: daysAgo(8) },
  { id: 'c-4', title: 'Règlement intérieur', subtitle: 'Administration', updatedAt: daysAgo(10) },
];
