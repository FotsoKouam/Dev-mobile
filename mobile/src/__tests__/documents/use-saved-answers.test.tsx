import * as SecureStore from 'expo-secure-store';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useSavedAnswers } from '../../features/saved/use-saved-answers';
import { toggleSavedAnswer } from '../../offline/answers';
import { saveConversationDetail } from '../../offline/cache';
import { __closeAllForTests, currentDb } from '../../offline/db';

beforeEach(async () => {
  await SecureStore.setItemAsync('userId', 'saved-user');
  await SecureStore.setItemAsync('userEmail', 'saved@example.test');
  const db = (await currentDb())!.db;
  await saveConversationDetail(db, {
    id: 'c1',
    title: 'Algo',
    updatedAt: '2026-12-29T10:00:00Z',
    messages: [{ id: 'm1', role: 'assistant', content: 'Réponse', createdAt: '2026-12-29T10:00:00Z', references: [], status: 'sent' }],
  });
  await toggleSavedAnswer(db, 'm1');
});
afterEach(async () => {
  await __closeAllForTests();
});

describe('useSavedAnswers', () => {
  it('charge les réponses enregistrées', async () => {
    const { result } = await renderHook(() => useSavedAnswers());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.answers.map((a) => a.messageId)).toEqual(['m1']);
  });

  it('retire une réponse de la liste et de la base', async () => {
    const { result } = await renderHook(() => useSavedAnswers());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.remove('m1'));
    expect(result.current.answers).toEqual([]);
    const again = await renderHook(() => useSavedAnswers());
    await waitFor(() => expect(again.result.current.loading).toBe(false));
    expect(again.result.current.answers).toEqual([]);
  });
});
