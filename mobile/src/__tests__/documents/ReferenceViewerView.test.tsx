import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { ReferencesSheet } from '../../components/ui/ReferencesSheet';
import { ReferenceViewerView } from '../../features/chat/ReferenceViewerView';
import { routes } from '../../navigation/routes';
import type { Reference } from '../../types/chat';

const ref: Reference = {
  id: 'r1',
  documentName: 'Algorithmique - Cours.pdf',
  location: 'Arbres',
  page: 12,
  excerpt: 'Un arbre binaire de recherche garde à gauche les valeurs plus petites.',
};

describe('ReferenceViewerView', () => {
  it('affiche le passage cité surligné avec sa page', async () => {
    await render(
      <ReferenceViewerView documentName={ref.documentName} location={ref.location} page={12} excerpt={ref.excerpt} onBack={jest.fn()} />,
    );
    expect(screen.getByText('Algorithmique - Cours.pdf')).toBeTruthy();
    expect(screen.getByText('Arbres · p. 12')).toBeTruthy();
    expect(screen.getByTestId('reference-highlight').props.children).toBe(ref.excerpt);
  });

  it('prévient quand le texte du passage manque', async () => {
    await render(<ReferenceViewerView documentName="Cours.pdf" onBack={jest.fn()} />);
    expect(screen.queryByTestId('reference-highlight')).toBeNull();
    expect(screen.getByText(/pas disponible/)).toBeTruthy();
  });
});

describe('ReferencesSheet', () => {
  it('ouvre le passage touché', async () => {
    const onOpen = jest.fn();
    await render(<ReferencesSheet visible references={[ref]} onClose={jest.fn()} onOpen={onOpen} />);
    await fireEvent.press(screen.getByTestId('reference-open-r1'));
    expect(onOpen).toHaveBeenCalledWith(ref);
  });
});

describe('routes.reference', () => {
  it('encode le nom et le texte du passage', () => {
    expect(routes.reference({ name: 'A & B.pdf', page: 3, excerpt: 'x y' })).toBe(
      '/reference?name=A%20%26%20B.pdf&location=&page=3&excerpt=x%20y',
    );
  });
});

import { parseDocument, splitAroundExcerpt } from '../../features/chat/ReferenceViewerView';

describe('document de plusieurs pages', () => {
  const passage = { pageNumber: 4, content: 'Le passage cité se trouve en page quatre.' };
  const text = [
    'Cours.pdf',
    '',
    ...[1, 2, 3, 4, 5].flatMap((page) => [
      `--- Page ${page} ---`,
      '',
      `Premier paragraphe de la page ${page}.`,
      '',
      ...(page === 4 ? [passage.content, ''] : []),
      `Dernier paragraphe de la page ${page}.`,
      '',
    ]),
  ].join('\n');

  it('place le passage en profondeur dans le document', () => {
    const pages = parseDocument(text);
    expect(pages.filter((p) => p.page !== null)).toHaveLength(5);
    expect(pages.find((p) => p.page === 4)?.paragraphs).toContain(passage.content);
    expect(pages.find((p) => p.page === 1)?.paragraphs).not.toContain(passage.content);
  });

  it('surligne seulement le passage et le retrouve dans son paragraphe', () => {
    expect(splitAroundExcerpt(`Avant. ${passage.content} Après.`, passage.content)).toEqual(['Avant. ', passage.content, ' Après.']);
    expect(splitAroundExcerpt('Autre texte', passage.content)).toBeNull();
  });

  it('affiche toutes les pages avec le passage surligné', async () => {
    await render(<ReferenceViewerView documentName="Cours.pdf" page={4} excerpt={passage.content} text={text} onBack={jest.fn()} />);
    expect(screen.getByText('p. 5')).toBeTruthy();
    expect(screen.getByTestId('reference-highlight').props.children).toBe(passage.content);
  });

  it('ouvre la bonne page même si le passage est coupé sur plusieurs lignes', async () => {
    await render(
      <ReferenceViewerView
        documentName="Cours.pdf"
        page={4}
        excerpt={'Le passage cité\nse trouve en   page quatre.'}
        text={text}
        onBack={jest.fn()}
      />,
    );
    expect(within(screen.getByTestId('reference-target-page')).getByText('p. 4')).toBeTruthy();
    expect(screen.getByTestId('reference-highlight').props.children).toBe(passage.content);
  });
});
