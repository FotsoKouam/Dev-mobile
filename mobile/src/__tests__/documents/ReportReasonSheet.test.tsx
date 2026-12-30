import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ReportReasonSheet } from '../../components/ui/ReportReasonSheet';
import { fr } from '../../i18n/fr';

describe('ReportReasonSheet', () => {
  it('propose les quatre raisons et renvoie celle choisie', async () => {
    const onSelect = jest.fn();
    await render(<ReportReasonSheet visible onSelect={onSelect} onClose={jest.fn()} />);
    for (const label of [fr.reportReasonWrong, fr.reportReasonOutdated, fr.reportReasonUnsupported, fr.reportReasonOther]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('report-sheet-unsupported'));
    expect(onSelect).toHaveBeenCalledWith('unsupported');
  });

  it('ne montre rien quand elle est fermée', async () => {
    await render(<ReportReasonSheet visible={false} onSelect={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByText(fr.reportTitle)).toBeNull();
  });
});
