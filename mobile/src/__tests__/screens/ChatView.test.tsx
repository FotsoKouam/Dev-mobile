import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CHAT_KEYBOARD_BEHAVIOR, ChatView, type ChatViewProps } from '../../features/chat/ChatView';
import { fr } from '../../i18n/fr';
import { mockMessages, mockPendingMessage, mockReferences } from '../fixtures/chat';

async function setup(overrides: Partial<ChatViewProps> = {}) {
  const props: ChatViewProps = {
    title: 'Titre',
    online: true,
    userName: 'Camille Martin',
    messages: [],
    onSend: jest.fn(),
    onMenuPress: jest.fn(),
    onAvatarPress: jest.fn(),
    ...overrides,
  };
  await render(<ChatView {...props} />);
  return { props };
}

describe('ChatView', () => {
  it('affiche l’état vide « Pose ta première question »', async () => {
    await setup();
    expect(screen.getByText(fr.chatEmptyTitle)).toBeTruthy();
    expect(screen.getByText(fr.chatEmptyBody)).toBeTruthy();
  });

  it('envoie la question saisie (trimée) et vide le champ', async () => {
    const { props } = await setup();
    await fireEvent.changeText(screen.getByTestId('chat-input'), '  Qu’est-ce qu’une dérivée ?  ');
    await fireEvent.press(screen.getByTestId('chat-send'));
    expect(props.onSend).toHaveBeenCalledWith('Qu’est-ce qu’une dérivée ?');
    expect(screen.getByTestId('chat-input').props.value).toBe('');
  });

  it('n’envoie pas une question de moins de 3 caractères', async () => {
    const { props } = await setup();
    await fireEvent.changeText(screen.getByTestId('chat-input'), 'ab');
    await fireEvent.press(screen.getByTestId('chat-send'));
    expect(props.onSend).not.toHaveBeenCalled();
  });

  it('affiche les bulles et ouvre le panneau des références', async () => {
    await setup({ messages: mockMessages });
    expect(screen.getByText(mockMessages[0].content)).toBeTruthy();
    expect(screen.getAllByText(fr.referencesTitle(3)).length).toBe(1);
    await fireEvent.press(screen.getByTestId('references-pill'));
    expect(screen.getByText(mockReferences[0].excerpt!)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('references-close'));
    expect(screen.queryByText(mockReferences[0].excerpt!)).toBeNull();
  });

  it('la flèche d’une référence de la liste ouvre directement le document', async () => {
    const { props } = await setup({ messages: mockMessages, onOpenReference: jest.fn() });
    await fireEvent.press(screen.getByTestId(`reference-row-${mockReferences[0].id}`));
    expect(props.onOpenReference).toHaveBeenCalledWith(expect.objectContaining({ id: mockReferences[0].id }));
  });

  it('le raccourci « Ajouter la conversation à un dossier » se déclenche', async () => {
    const { props } = await setup({ messages: mockMessages, onAddToFolder: jest.fn() });
    await fireEvent.press(screen.getByTestId('add-to-folder'));
    expect(props.onAddToFolder).toHaveBeenCalled();
  });

  it('sans raccourci, la phrase n’est pas affichée', async () => {
    await setup({ messages: mockMessages });
    expect(screen.queryByTestId('add-to-folder')).toBeNull();
  });

  it('hors ligne : bandeau toujours visible, « En attente de connexion », références consultables', async () => {
    await setup({ online: false, messages: [...mockMessages, mockPendingMessage] });
    expect(screen.getByText(fr.chatOfflineBanner)).toBeTruthy();
    expect(screen.queryByLabelText('Masquer le bandeau')).toBeNull();
    expect(screen.getByText(fr.chatPending)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('references-pill'));
    expect(screen.getByText(mockReferences[0].excerpt!)).toBeTruthy();
    expect(screen.getByText(fr.chatOfflineBanner)).toBeTruthy();
  });

  it('en ligne : pas de bandeau', async () => {
    await setup({ online: true, messages: mockMessages });
    expect(screen.queryByTestId('offline-banner')).toBeNull();
  });

  it('bannière : menu et avatar déclenchent leurs actions', async () => {
    const { props } = await setup();
    await fireEvent.press(screen.getByLabelText(fr.openMenu));
    await fireEvent.press(screen.getByLabelText(fr.openProfile));
    expect(props.onMenuPress).toHaveBeenCalled();
    expect(props.onAvatarPress).toHaveBeenCalled();
  });

  it('affiche le message d’erreur fourni', async () => {
    await setup({ errorMessage: fr.errorServer });
    expect(screen.getByText(fr.errorServer)).toBeTruthy();
  });
  it('question « Non envoyé » : toucher la bulle relance l’envoi', async () => {
    const onRetry = jest.fn();
    const failed = { ...mockPendingMessage, id: 'local-9', status: 'failed' as const };
    await setup({ messages: [failed], onRetry });
    expect(screen.getByText(`${fr.chatFailed} · ${fr.chatRetry}`)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('message-retry'));
    expect(onRetry).toHaveBeenCalledWith('local-9');
  });

  it('clavier : la zone liste + saisie est poussée au-dessus du clavier sur Android comme sur iOS', async () => {
    await setup();
    expect(CHAT_KEYBOARD_BEHAVIOR).toBe('padding');
    const area = screen.getByTestId('chat-keyboard-area');
    // Le champ de saisie est bien dans la zone qui remonte avec le clavier.
    expect(screen.getByTestId('chat-input')).toBeTruthy();
    expect(area).toContainElement(screen.getByTestId('chat-input'));
  });
});
