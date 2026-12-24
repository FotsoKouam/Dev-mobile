// Données simulées — la liste réelle des documents n'est pas branchée dans ce lot.
import type { DocumentItem } from '../types/chat';

export const mockDocuments: DocumentItem[] = [
  { id: 'd-1', name: 'Cours_Maths_TS.pdf', type: 'pdf', date: '2025-09-12', sizeLabel: '4 Mo' },
  { id: 'd-2', name: 'Physique_Chimie.pdf', type: 'pdf', date: '2025-09-10', sizeLabel: '3 Mo' },
  { id: 'd-3', name: 'Règlement_intérieur.pdf', type: 'pdf', date: '2025-09-08', sizeLabel: '2 Mo' },
  { id: 'd-4', name: 'Méthode_exercice.pdf', type: 'pdf', date: '2025-09-05', sizeLabel: '1 Mo' },
];
