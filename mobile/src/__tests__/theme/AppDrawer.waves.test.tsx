import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { AppDrawer } from '../../components/ui/AppDrawer';
import { fr } from '../../i18n/fr';

describe('AppDrawer : décor', () => {
  it('reste utilisable avec les vagues (le menu est toujours affiché)', async () => {
    await render(
      <AppDrawer visible userName="Camille Martin" online onClose={jest.fn()} onNavigate={jest.fn()} />,
    );
    expect(screen.getByText(fr.drawerMyConversations)).toBeTruthy();
    expect(screen.getByTestId('drawer-user')).toBeTruthy();
  });
});
