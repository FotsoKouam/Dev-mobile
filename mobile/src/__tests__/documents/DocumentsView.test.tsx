import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { DocumentsView, type DocumentsViewProps } from '../../features/documents/DocumentsView';
import { fr } from '../../i18n/fr';
import type { CachedDocument } from '../../types/documents';

const doc = (id: string, extra: Partial<CachedDocument> = {}): CachedDocument => ({
  id,
  name: `Cours ${id}.pdf`,
  fileType: 'pdf',
  spaceId: 's1',
  spaceName: 'Algorithmique',
  versionId: `${id}-v1`,
  versionNumber: 1,
  mimeType: 'application/pdf',
  sizeBytes: 2 * 1024 * 1024,
  checksumSha256: 'abc',
  updatedAt: '2026-12-01T00:00:00Z',
  downloaded: false,
  outdated: false,
  ...extra,
});

async function setup(overrides: Partial<DocumentsViewProps> = {}) {
  const props: DocumentsViewProps = {
    documents: [doc('a'), doc('b', { downloaded: true, localPath: 'file:///b.pdf' })],
    loading: false,
    online: true,
    message: null,
    storageBytes: 2 * 1024 * 1024,
    progress: {},
    search: '',
    onSearchChange: jest.fn(),
    onOpen: jest.fn(),
    ...overrides,
  };
  await render(<DocumentsView {...props} />);
  return { props };
}

describe('DocumentsView', () => {
  it('affiche les documents, l\'espace occupé et l\'état de chaque document', async () => {
    await setup();
    expect(screen.getByText('Cours a.pdf')).toBeTruthy();
    expect(screen.getByText(`${fr.documentsStorage} : 2.0 Mo`)).toBeTruthy();
    expect(screen.getByText(fr.documentsDownloaded)).toBeTruthy();
  });

  it('une ligne ouvre le document (flèche) ; plus d\'icône de suppression ni de téléchargement', async () => {
    const { props } = await setup();
    await fireEvent.press(screen.getByTestId('document-open-a'));
    expect(props.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(screen.queryByTestId('document-remove-b')).toBeNull();
    expect(screen.queryByTestId('document-download-a')).toBeNull();
  });

  it('document périmé : avertissement affiché', async () => {
    await setup({ documents: [doc('c', { downloaded: true, outdated: true, localPath: 'file:///c.pdf' })] });
    expect(screen.getByText(fr.documentsOutdated)).toBeTruthy();
  });

  it('téléchargement en cours : progression affichée', async () => {
    await setup({ progress: { a: 0.4 } });
    expect(screen.getByText(`${fr.documentsDownloading} 40 %`)).toBeTruthy();
  });

  it('hors ligne : bandeau affiché ; liste vide et recherche sans résultat', async () => {
    await setup({ online: false, documents: [] });
    expect(screen.getByTestId('offline-banner')).toBeTruthy();
    expect(screen.getByText(fr.documentsEmpty)).toBeTruthy();
  });

  it('recherche sans résultat : message dédié', async () => {
    await setup({ documents: [], search: 'zzz' });
    expect(screen.getByText(fr.documentsNoResult)).toBeTruthy();
  });

  it('la saisie dans la recherche est transmise', async () => {
    const { props } = await setup();
    await fireEvent.changeText(screen.getByLabelText(fr.documentsSearch), 'graphes');
    expect(props.onSearchChange).toHaveBeenCalledWith('graphes');
  });

  it('message d\'erreur annoncé aux lecteurs d\'écran', async () => {
    await setup({ message: fr.documentsDownloadFailed });
    expect(screen.getByRole('alert', { name: fr.documentsDownloadFailed })).toBeTruthy();
  });
});

describe('Consultation d’un document', () => {
  it('appuyer sur une ligne demande son ouverture', async () => {
    const { props } = await setup();
    await fireEvent.press(screen.getByTestId('document-open-b'));
    expect(props.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
  });
});
