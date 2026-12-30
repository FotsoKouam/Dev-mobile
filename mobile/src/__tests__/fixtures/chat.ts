// Données simulées — aucune donnée réelle, aucun appel réseau.
import type { ChatMessage, Reference } from '../../types/chat';

export const mockReferences: Reference[] = [
  {
    id: 'ref-1',
    documentName: 'Cours_Maths_TS.pdf',
    location: 'Chapitre 4',
    page: 12,
    excerpt: '« La dérivée d’une fonction composée d’une fonction… »',
  },
  {
    id: 'ref-2',
    documentName: 'Exercices_Maths_TS.pdf',
    location: 'Exercice 3',
    page: 18,
    excerpt: '« On applique la règle de chaîne pour… »',
  },
  {
    id: 'ref-3',
    documentName: 'Projet_Stage.pdf',
    location: 'Annexe 4',
    page: 15,
    excerpt: '« Exemple de fonctions composées : f(g(x))… »',
  },
];

export const mockConversationTitle = 'Dérivée d’une fonction';

export const mockMessages: ChatMessage[] = [
  {
    id: 'm-1',
    role: 'user',
    content: 'Comment calculer la dérivée d’une fonction composée ?',
    createdAt: '2025-09-12T09:41:00.000Z',
    references: [],
    status: 'sent',
  },
  {
    id: 'm-2',
    role: 'assistant',
    content:
      'La dérivée d’une fonction composée se calcule avec la règle de la chaîne :\n(f ∘ g)′(x) = f′(g(x)) × g′(x).',
    createdAt: '2025-09-12T09:41:05.000Z',
    references: mockReferences,
    status: 'sent',
  },
];

export const mockPendingMessage: ChatMessage = {
  id: 'm-3',
  role: 'user',
  content: 'Exercice sur les limites',
  createdAt: '2025-09-12T09:45:00.000Z',
  references: [],
  status: 'pending',
};
