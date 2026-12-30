import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { MoveConversationSheet } from '../../features/conversations/MoveConversationSheet';
import type { ConversationSummary } from '../../types/chat';

const conv: ConversationSummary = { id: 'c1', title: 'Arbres', updatedAt: '2026-12-29T10:00:00Z' };

describe('Suppression d’une conversation', () => {
  it('demande confirmation avant de supprimer', async () => {
    const onDelete = jest.fn();
    const onClose = jest.fn();
    await render(<MoveConversationSheet conversation={conv} folders={[]} onMove={jest.fn()} onDelete={onDelete} onClose={onClose} />);
    await fireEvent.press(screen.getByTestId('move-sheet-__delete__'));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('Supprimer cette conversation ?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('delete-conversation-dialog-confirm'));
    expect(onDelete).toHaveBeenCalledWith('c1');
  });

  it('annuler ne supprime rien', async () => {
    const onDelete = jest.fn();
    await render(<MoveConversationSheet conversation={conv} folders={[]} onMove={jest.fn()} onDelete={onDelete} onClose={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('move-sheet-__delete__'));
    await fireEvent.press(screen.getByTestId('delete-conversation-dialog-cancel'));
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('sans action de suppression, l’option n’est pas proposée', async () => {
    await render(<MoveConversationSheet conversation={conv} folders={[]} onMove={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByTestId('move-sheet-__delete__')).toBeNull();
  });
});
