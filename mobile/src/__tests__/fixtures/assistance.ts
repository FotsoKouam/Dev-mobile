import type { AssistanceSheet } from '../../types/assistance';

export const sheet: AssistanceSheet = {
  code: 'PROJ-A12',
  name: 'Vidéoprojecteur',
  location: 'Salle A12',
  updatedAt: '2027-01-01T10:00:00Z',
  steps: [
    { title: 'Brancher', instruction: 'Branchez le câble.', proof: { documentId: 'd1', documentName: 'Guide.pdf', page: 3, excerpt: 'Branchez le câble' } },
    { title: 'Nettoyer', instruction: 'Nettoyez la lentille.', warning: 'Laissez refroidir 10 minutes.' },
  ],
};
