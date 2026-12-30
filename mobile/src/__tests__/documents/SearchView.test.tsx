import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SearchView, type SearchViewProps } from '../../features/search/SearchView';
import { fr } from '../../i18n/fr';

const passage = { chunkId: 'c1', documentId: 'd1', documentName: 'Cours_Graphes.pdf', spaceId: 's1', spaceName: 'Algo', page: 4, content: 'Un graphe est un ensemble de sommets.' };

async function setup(overrides: Partial<SearchViewProps> = {}) {
  const props: SearchViewProps = {
    query: '',
    onQueryChange: jest.fn(),
    onSubmit: jest.fn(),
    results: [],
    searched: false,
    loading: false,
    online: true,
    errorMessage: null,
    ...overrides,
  };
  await render(<SearchView {...props} />);
  return { props };
}

describe('SearchView', () => {
  it('avant toute recherche : explique la saisie, sans « aucun résultat »', async () => {
    await setup();
    expect(screen.getByText(fr.searchHint)).toBeTruthy();
    expect(screen.queryByText(fr.searchNoResult)).toBeNull();
  });

  it('affiche document, espace, page et extrait', async () => {
    await setup({ results: [passage], searched: true });
    expect(screen.getByText('Cours_Graphes.pdf')).toBeTruthy();
    expect(screen.getByText('Algo · p. 4')).toBeTruthy();
    expect(screen.getByText('Un graphe est un ensemble de sommets.')).toBeTruthy();
  });

  it('recherche faite sans résultat : message dédié', async () => {
    await setup({ searched: true });
    expect(screen.getByText(fr.searchNoResult)).toBeTruthy();
  });

  it('hors ligne : bandeau et limite expliquée', async () => {
    await setup({ online: false });
    expect(screen.getByTestId('offline-banner')).toBeTruthy();
    expect(screen.getByText(fr.searchOfflineNotice)).toBeTruthy();
  });

  it('la validation du clavier lance la recherche', async () => {
    const { props } = await setup({ query: 'graphe' });
    await fireEvent(screen.getByLabelText(fr.searchPlaceholder), 'submitEditing');
    expect(props.onSubmit).toHaveBeenCalled();
  });

  it('erreur annoncée aux lecteurs d\'écran', async () => {
    await setup({ errorMessage: fr.errorNetwork });
    expect(screen.getByRole('alert', { name: fr.errorNetwork })).toBeTruthy();
  });

  it('toucher un résultat ouvre le document au passage trouvé', async () => {
    const onOpenPassage = jest.fn();
    await setup({ searched: true, results: [passage], onOpenPassage });
    await fireEvent.press(screen.getByTestId('search-result-c1'));
    expect(onOpenPassage).toHaveBeenCalledWith(passage);
  });
});
