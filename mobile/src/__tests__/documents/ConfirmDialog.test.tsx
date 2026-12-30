import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

describe('ConfirmDialog', () => {
  it('demande confirmation puis agit, ou annule', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(<ConfirmDialog visible title="Supprimer ?" message="Définitif" confirmLabel="Supprimer" destructive onConfirm={onConfirm} onCancel={onCancel} testID="dlg" />);
    expect(screen.getByText('Supprimer ?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('dlg-cancel'));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('dlg-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('sans annulation : simple message avec un bouton', async () => {
    await render(<ConfirmDialog visible title="Info" confirmLabel="OK" onConfirm={jest.fn()} testID="dlg" />);
    expect(screen.queryByTestId('dlg-cancel')).toBeNull();
  });
});
