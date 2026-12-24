import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ChatScreen } from '../../features/chat/ChatScreen';
import { fr } from '../../i18n/fr';

jest.mock('../../features/chat/use-chat', () => ({
  useChat: () => ({
    title: null,
    messages: [],
    loading: false,
    sending: false,
    errorMessage: null,
    online: true,
    send: jest.fn(),
  }),
}));

describe('ChatScreen (tiroir)', () => {
  it('ouvre le tiroir et navigue vers Mes conversations', async () => {
    await render(<ChatScreen />);
    await fireEvent.press(screen.getByLabelText(fr.openMenu));
    expect(screen.getByText(fr.drawerSettings)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(fr.drawerMyConversations));
    expect(router.navigate).toHaveBeenCalledWith('/conversations');
  });

  it('l’avatar ouvre le profil', async () => {
    await render(<ChatScreen />);
    await fireEvent.press(screen.getByLabelText(fr.openProfile));
    expect(router.navigate).toHaveBeenCalledWith('/profile');
  });
});
