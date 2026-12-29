import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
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
      '/chat/reference?name=A%20%26%20B.pdf&location=&page=3&excerpt=x%20y',
    );
  });
});
