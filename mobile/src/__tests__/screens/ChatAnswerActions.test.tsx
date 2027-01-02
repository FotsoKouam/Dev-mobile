import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChatView, type ChatViewProps } from '../../features/chat/ChatView';
import { fr } from '../../i18n/fr';
import type { ChatMessage } from '../../types/chat';

const answer: ChatMessage = {
  id: 'a1',
  role: 'assistant',
  content: 'Une dérivée mesure une variation.',
  createdAt: '2026-12-29T10:00:00Z',
  references: [],
  status: 'sent',
};
const question: ChatMessage = { ...answer, id: 'q1', role: 'user', content: 'Qu’est-ce qu’une dérivée ?' };

async function setup(overrides: Partial<ChatViewProps> = {}) {
  const props: ChatViewProps = {
    title: 'Titre',
    online: true,
    userName: 'Camille Martin',
    messages: [question, answer],
    onSend: jest.fn(),
    onMenuPress: jest.fn(),
    onAvatarPress: jest.fn(),
    onToggleSave: jest.fn(),
    onReport: jest.fn(),
    savedIds: new Set(),
    reportedIds: new Set(),
    ...overrides,
  };
  await render(<ChatView {...props} />);
  return props;
}

describe('actions sur une réponse', () => {
  it('affiche les boutons seulement sous la réponse de l’assistant', async () => {
    await setup();
    expect(screen.getByTestId('answer-save-a1')).toBeTruthy();
    expect(screen.getByTestId('answer-report-a1')).toBeTruthy();
    expect(screen.queryByTestId('answer-save-q1')).toBeNull();
  });

  it('enregistre la réponse', async () => {
    const props = await setup();
    await fireEvent.press(screen.getByTestId('answer-save-a1'));
    expect(props.onToggleSave).toHaveBeenCalledWith('a1');
  });

  it('signale : choix de la raison puis envoi à la file', async () => {
    const props = await setup();
    await fireEvent.press(screen.getByTestId('answer-report-a1'));
    expect(screen.getByText(fr.reportTitle)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('report-sheet-outdated'));
    expect(props.onReport).toHaveBeenCalledWith('a1', 'outdated');
    expect(screen.getByText(fr.reportQueued)).toBeTruthy();
  });

  it('toucher de nouveau le drapeau annule le signalement', async () => {
    const onCancelReport = jest.fn();
    const props = await setup({ reportedIds: new Set(['a1']), onCancelReport });
    await fireEvent.press(screen.getByTestId('answer-report-a1'));
    expect(onCancelReport).toHaveBeenCalledWith('a1');
    expect(props.onReport).not.toHaveBeenCalled();
    expect(screen.getByText(fr.reportCancelled)).toBeTruthy();
  });

  it('sans actions fournies, aucun bouton n’apparaît', async () => {
    await setup({ onToggleSave: undefined, onReport: undefined });
    expect(screen.queryByTestId('answer-save-a1')).toBeNull();
  });

  it('copie et partage la réponse seulement', async () => {
    const onCopy = jest.fn();
    const onShare = jest.fn();
    await setup({ onCopy, onShare });
    expect(screen.queryByTestId('answer-copy-q1')).toBeNull();
    await fireEvent.press(screen.getByTestId('answer-copy-a1'));
    expect(onCopy).toHaveBeenCalledWith(answer);
    expect(screen.getByText(fr.answerCopied)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('answer-share-a1'));
    expect(onShare).toHaveBeenCalledWith(answer);
  });
});
