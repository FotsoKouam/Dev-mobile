import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChatView, type ChatViewProps } from '../../features/chat/ChatView';
import { fr } from '../../i18n/fr';
import { mockMessages, mockPendingMessage, mockReferences } from '../../mocks/chat';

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

  it('hors ligne : bandeau masquable et message « En attente de connexion »', async () => {
    await setup({ online: false, messages: [...mockMessages, mockPendingMessage] });
    expect(screen.getByText(fr.chatOfflineBanner)).toBeTruthy();
    expect(screen.getByText(fr.chatPending)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(fr.chatDismissBanner));
    expect(screen.queryByText(fr.chatOfflineBanner)).toBeNull();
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
});
