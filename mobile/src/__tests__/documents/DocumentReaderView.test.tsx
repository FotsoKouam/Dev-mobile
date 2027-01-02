import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { DocumentReaderView } from '../../features/documents/DocumentReaderView';
import { fr } from '../../i18n/fr';
import { toParagraphs } from '../../utils/document-paragraphs';

const base = { name: 'Chapitre 5', version: 2, loading: false, message: null, onBack: jest.fn() };

describe('lecture d’un document', () => {
  it('affiche le texte page par page et propose le fichier d’origine', async () => {
    const onOpenOriginal = jest.fn();
    await render(
      <DocumentReaderView
        {...base}
        pages={[
          { pageNumber: 1, text: 'Les graphes orientés.' },
          { pageNumber: 2, text: 'Le routage.' },
        ]}
        onOpenOriginal={onOpenOriginal}
      />,
    );
    expect(screen.getByText('Les graphes orientés.')).toBeTruthy();
    expect(screen.getByText('Version 2 · 2 pages')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('document-open-original'));
    expect(onOpenOriginal).toHaveBeenCalled();
  });

  it('prévient quand il n’y a pas de texte', async () => {
    await render(<DocumentReaderView {...base} pages={[]} />);
    expect(screen.getByText(fr.documentNoText)).toBeTruthy();
    expect(screen.queryByTestId('document-open-original')).toBeNull();
  });

  it('recolle les lignes coupées et garde les listes', () => {
    expect(toParagraphs('Un graphe est\nun ensemble de sommets.\n- orienté\n- pondéré\n\nFin')).toEqual([
      'Un graphe est un ensemble de sommets.',
      '- orienté',
      '- pondéré',
      'Fin',
    ]);
  });
});
