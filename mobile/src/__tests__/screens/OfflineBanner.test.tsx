import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { fr } from '../../i18n/fr';

describe('OfflineBanner', () => {
  it('affiche le message puis se masque avec la croix', async () => {
    await render(<OfflineBanner />);
    expect(screen.getByText(fr.chatOfflineBanner)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('offline-banner-close'));
    expect(screen.queryByTestId('offline-banner')).toBeNull();
  });
});
