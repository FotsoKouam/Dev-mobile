import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { DocumentsScreen } from '../../features/documents/DocumentsScreen';
import type { CachedDocument } from '../../types/documents';

const mockRemove = jest.fn(async () => {});
const mockOpen = jest.fn();
const doc: CachedDocument = {
  id: 'd1', name: 'Cours.pdf', fileType: 'pdf', spaceId: 's', spaceName: 'Algo', versionId: 'v1', versionNumber: 1,
  sizeBytes: 100, checksumSha256: 'x', downloaded: true, localPath: 'file:///d1.pdf', outdated: false,
} as CachedDocument;

jest.mock('../../features/documents/use-documents', () => ({
  useDocuments: () => ({
    documents: [doc], loading: false, online: true, message: null, storageBytes: 100, progress: {}, search: '',
    setSearch: jest.fn(), download: jest.fn(), remove: mockRemove, open: mockOpen,
  }),
}));

describe('DocumentsScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('demande confirmation avant de supprimer un document du téléphone', async () => {
    await render(<DocumentsScreen />);
    await fireEvent.press(screen.getByTestId('document-remove-d1'));
    expect(mockRemove).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('remove-document-dialog-cancel'));
    expect(mockRemove).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('document-remove-d1'));
    await fireEvent.press(screen.getByTestId('remove-document-dialog-confirm'));
    expect(mockRemove).toHaveBeenCalledWith(doc);
  });

  it('hors ligne, un document non téléchargé affiche une bulle avec OK', async () => {
    mockOpen.mockResolvedValueOnce({ kind: 'unavailable' });
    await render(<DocumentsScreen />);
    await fireEvent.press(screen.getByTestId('document-open-d1'));
    expect(await screen.findByText('Document indisponible')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('document-unavailable-dialog-confirm'));
    expect(screen.queryByTestId('document-unavailable-dialog-confirm')).toBeNull();
  });
});
