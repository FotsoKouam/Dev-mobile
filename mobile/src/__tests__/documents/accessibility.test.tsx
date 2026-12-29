import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { ChatView } from '../../features/chat/ChatView';
import { DocumentsView } from '../../features/documents/DocumentsView';
import { SavedAnswersView } from '../../features/saved/SavedAnswersView';
import { SearchView } from '../../features/search/SearchView';
import type { ChatMessage } from '../../types/chat';
import type { CachedDocument } from '../../types/documents';

/** Chaque élément pressable doit avoir un rôle et un nom lisibles par le lecteur d'écran. */
function assertButtonsAreLabelled() {
  const buttons = screen.queryAllByRole('button');
  const named = screen.queryAllByRole('button', { name: /\S/ });
  expect(buttons.length).toBeGreaterThan(0);
  expect(named).toHaveLength(buttons.length);
}

const doc: CachedDocument = {
  id: 'a', name: 'Cours.pdf', fileType: 'pdf', spaceId: 's', spaceName: 'Algo', versionId: 'v', versionNumber: 1,
  mimeType: 'application/pdf', sizeBytes: 1000, checksumSha256: 'x', updatedAt: '2026-12-01T00:00:00Z', downloaded: false, outdated: false,
};
const answer: ChatMessage = { id: 'a1', role: 'assistant', content: 'Réponse', createdAt: '2026-12-29T10:00:00Z', references: [], status: 'sent' };

describe('accessibilité des écrans ajoutés', () => {
  it('Documents', async () => {
    await render(
      <DocumentsView documents={[doc]} loading={false} online progress={{}} message={null} storageBytes={0} search="" onSearchChange={jest.fn()} onDownload={jest.fn()} onRemove={jest.fn()} onOpen={jest.fn()} />,
    );
    assertButtonsAreLabelled();
  });

  it('Recherche', async () => {
    await render(
      <SearchView query="graphe" onQueryChange={jest.fn()} onSubmit={jest.fn()} results={[]} searched loading={false} online errorMessage={null} onBack={jest.fn()} />,
    );
    assertButtonsAreLabelled();
  });

  it('Réponses enregistrées', async () => {
    await render(
      <SavedAnswersView
        answers={[{ messageId: 'a1', content: 'Réponse', conversationId: 'c', conversationTitle: 'Algo', savedAt: '2026-12-29T10:00:00Z' }]}
        loading={false}
        onOpen={jest.fn()}
        onRemove={jest.fn()}
      />,
    );
    assertButtonsAreLabelled();
  });

  it('Chat avec boutons enregistrer et signaler', async () => {
    await render(
      <ChatView title="T" online userName="Camille" messages={[answer]} onSend={jest.fn()} onMenuPress={jest.fn()} onAvatarPress={jest.fn()} onToggleSave={jest.fn()} onReport={jest.fn()} />,
    );
    assertButtonsAreLabelled();
    expect(screen.getByLabelText('Enregistrer la réponse')).toBeTruthy();
    expect(screen.getByLabelText('Signaler comme incorrecte')).toBeTruthy();
  });
});
