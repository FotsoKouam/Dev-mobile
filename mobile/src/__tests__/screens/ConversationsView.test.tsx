import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ConversationsView, type ConversationsViewProps } from '../../features/conversations/ConversationsView';
import { fr } from '../../i18n/fr';
import { mockConversations, mockFolders } from '../../mocks/conversations';

async function setup(overrides: Partial<ConversationsViewProps> = {}) {
  const props: ConversationsViewProps = {
    conversations: mockConversations,
    folders: mockFolders,
    online: true,
    onOpenConversation: jest.fn(),
    onNewConversation: jest.fn(),
    onCreateFolder: jest.fn(),
    ...overrides,
  };
  await render(<ConversationsView {...props} />);
  return { props };
}

describe('ConversationsView', () => {
  it('affiche dossiers, sections et étiquette de dossier', async () => {
    await setup();
    expect(screen.getByText(fr.foldersSection)).toBeTruthy();
    expect(screen.getByText(fr.recentSection)).toBeTruthy();
    expect(screen.getByText(fr.lastWeekSection)).toBeTruthy();
    expect(screen.getByText('Projet de stage')).toBeTruthy();
    // « Math » : carte de dossier + étiquette sur la conversation
    expect(screen.getAllByText('Math').length).toBe(2);
  });

  it('filtre par recherche', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText(fr.conversationsSearch), 'matrices');
    expect(screen.getByText('Exercices sur les matrices')).toBeTruthy();
    expect(screen.queryByText('Projet de stage')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(fr.conversationsSearch), 'zzz');
    expect(screen.getByText(fr.conversationsNoResult)).toBeTruthy();
  });

  it('déclenche nouvelle conversation, créer un dossier et ouverture', async () => {
    const { props } = await setup();
    await fireEvent.press(screen.getByLabelText(fr.newConversation));
    await fireEvent.press(screen.getByLabelText(fr.createFolder));
    await fireEvent.press(screen.getByText('Projet de stage'));
    expect(props.onNewConversation).toHaveBeenCalled();
    expect(props.onCreateFolder).toHaveBeenCalled();
    expect(props.onOpenConversation).toHaveBeenCalledWith('c-3');
  });

  it('affiche le bandeau hors ligne et l’état vide', async () => {
    await setup({ online: false, conversations: [] });
    expect(screen.getByText(fr.chatOfflineBanner)).toBeTruthy();
    expect(screen.getByText(fr.conversationsEmpty)).toBeTruthy();
  });
});
