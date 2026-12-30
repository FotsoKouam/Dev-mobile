import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppDrawer } from '../../components/ui/AppDrawer';

const props = { userName: 'Élie', online: true, onNavigate: jest.fn() };

describe('AppDrawer', () => {
  it('s’ouvre avec ses rubriques et navigue', async () => {
    const onNavigate = jest.fn();
    await render(<AppDrawer {...props} visible onClose={jest.fn()} onNavigate={onNavigate} />);
    await fireEvent.press(screen.getByLabelText('Mes documents'));
    expect(onNavigate).toHaveBeenCalledWith('documents');
  });

  it('se ferme d’un appui en dehors du panneau', async () => {
    const onClose = jest.fn();
    await render(<AppDrawer {...props} visible onClose={onClose} />);
    await fireEvent.press(screen.getByTestId('drawer-scrim'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reste fermé tant qu’il n’est pas demandé', async () => {
    await render(<AppDrawer {...props} visible={false} onClose={jest.fn()} />);
    expect(screen.queryByTestId('drawer-scrim')).toBeNull();
  });
});
