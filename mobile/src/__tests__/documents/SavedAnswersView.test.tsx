import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SavedAnswersView } from '../../features/saved/SavedAnswersView';
import { fr } from '../../i18n/fr';
import type { SavedAnswer } from '../../offline/answers';

const answer: SavedAnswer = {
  messageId: 'm1',
  content: 'Une dérivée mesure une variation.',
  conversationId: 'c1',
  conversationTitle: 'Les dérivées',
  savedAt: '2026-12-29T10:00:00Z',
};

describe('SavedAnswersView', () => {
  it('affiche la réponse et sa conversation, puis l’ouvre', async () => {
    const onOpen = jest.fn();
    await render(<SavedAnswersView answers={[answer]} loading={false} onOpen={onOpen} onRemove={jest.fn()} />);
    expect(screen.getByText('Les dérivées')).toBeTruthy();
    expect(screen.getByText(answer.content)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('saved-open-m1'));
    expect(onOpen).toHaveBeenCalledWith(answer);
  });

  it('retire une réponse', async () => {
    const onRemove = jest.fn();
    await render(<SavedAnswersView answers={[answer]} loading={false} onOpen={jest.fn()} onRemove={onRemove} />);
    await fireEvent.press(screen.getByTestId('saved-remove-m1'));
    expect(onRemove).toHaveBeenCalledWith(answer);
  });

  it('explique comment enregistrer quand la liste est vide', async () => {
    await render(<SavedAnswersView answers={[]} loading={false} onOpen={jest.fn()} onRemove={jest.fn()} />);
    expect(screen.getByText(fr.savedAnswersEmpty)).toBeTruthy();
  });
});
