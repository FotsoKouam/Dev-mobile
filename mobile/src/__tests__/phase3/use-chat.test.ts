import { act, renderHook, waitFor } from '@testing-library/react-native';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { useChat } from '../../features/chat/use-chat';
import { fr } from '../../i18n/fr';
import * as api from '../../services/conversations';
import { ApiError } from '../../services/http';
import type { ChatMessage } from '../../types/chat';

jest.mock('../../services/conversations');
const mocked = jest.mocked(api);

const QUESTION = 'Comment calculer une dérivée ?';
const msg = (id: string, role: ChatMessage['role'], content: string): ChatMessage => ({
  id,
  role,
  content,
  createdAt: '2025-01-01T00:00:00Z',
  references: [],
  status: 'sent',
});
const setOnline = (isConnected: boolean) => jest.mocked(NetInfo.useNetInfo).mockReturnValue({ isConnected } as never);

let logSpies: jest.SpyInstance[] = [];
beforeEach(() => {
  logSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => jest.spyOn(console, m));
});
afterEach(() => {
  // Ni la question ni le jeton ne doivent apparaître dans les logs.
  for (const spy of logSpies) {
    const output = JSON.stringify(spy.mock.calls);
    expect(output).not.toContain(QUESTION);
    expect(output).not.toContain('secret-token');
    spy.mockRestore();
  }
});

describe('useChat', () => {
  it('succès : crée la conversation, envoie la question et affiche la réponse', async () => {
    mocked.createConversation.mockResolvedValue({ id: 'c1', title: QUESTION, updatedAt: '' });
    mocked.postMessage.mockResolvedValue({
      userMessage: msg('u1', 'user', QUESTION),
      assistantMessage: msg('a1', 'assistant', 'Réponse'),
    });
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(['u1', 'a1']));
    expect(mocked.postMessage).toHaveBeenCalledWith('c1', QUESTION);
    expect(result.current.conversationId).toBe('c1');
    expect(result.current.errorMessage).toBeNull();
  });

  it('charge l’historique d’une conversation existante', async () => {
    mocked.getConversation.mockResolvedValue({
      id: 'c2',
      title: 'Matrices',
      updatedAt: '',
      messages: [msg('u', 'user', 'Q'), msg('a', 'assistant', 'R')],
    });
    const { result } = await renderHook(() => useChat('c2'));
    await waitFor(() => expect(result.current.title).toBe('Matrices'));
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.loading).toBe(false);
  });

  it('401 : efface la session et revient à /login (session expirée)', async () => {
    await SecureStore.setItemAsync('accessToken', 'secret-token');
    mocked.getConversation.mockRejectedValue(new ApiError('unauthorized', 401));
    await renderHook(() => useChat('c3'));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/login', params: { reason: 'expired' } }),
    );
    expect(await SecureStore.getItemAsync('accessToken')).toBeNull();
  });

  it('403 : « Le chat est réservé aux comptes utilisateurs. »', async () => {
    mocked.createConversation.mockRejectedValue(new ApiError('forbidden', 403));
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.errorMessage).toBe(fr.chatForbidden));
    expect(result.current.messages[0].status).toBe('failed');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('503 : « La réponse est temporairement indisponible. »', async () => {
    mocked.getConversation.mockResolvedValue({ id: 'c4', title: 'T', updatedAt: '', messages: [] });
    mocked.postMessage.mockRejectedValue(new ApiError('unavailable', 503));
    const { result } = await renderHook(() => useChat('c4'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.errorMessage).toBe(fr.chatUnavailable));
  });

  it('hors ligne : n’envoie pas, garde la question en attente, puis l’envoie au retour du réseau', async () => {
    setOnline(false);
    mocked.createConversation.mockResolvedValue({ id: 'c5', title: 'T', updatedAt: '' });
    mocked.postMessage.mockResolvedValue({
      userMessage: msg('u5', 'user', QUESTION),
      assistantMessage: msg('a5', 'assistant', 'R'),
    });
    const { result, rerender } = await renderHook(() => useChat());
    expect(result.current.online).toBe(false);
    await act(async () => result.current.send(QUESTION));
    expect(result.current.messages[0].status).toBe('pending');
    expect(mocked.createConversation).not.toHaveBeenCalled();
    expect(mocked.postMessage).not.toHaveBeenCalled();

    setOnline(true);
    await rerender({});
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(['u5', 'a5']));
    expect(mocked.postMessage).toHaveBeenCalledTimes(1);
  });
  it('404 à la création (route absente du serveur) : message « indisponible », pas « introuvable »', async () => {
    mocked.createConversation.mockRejectedValue(new ApiError('notFound', 404));
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.errorMessage).toBe(fr.chatUnavailable));
    expect(result.current.errorMessage).not.toBe(fr.conversationNotFound);
    expect(result.current.messages[0].status).toBe('failed');
  });

  it('retry : renvoie une question « Non envoyé » et affiche la réponse', async () => {
    mocked.createConversation
      .mockRejectedValueOnce(new ApiError('unavailable', 503))
      .mockResolvedValueOnce({ id: 'c6', title: 'T', updatedAt: '' });
    mocked.postMessage.mockResolvedValue({
      userMessage: msg('u6', 'user', QUESTION),
      assistantMessage: msg('a6', 'assistant', 'R'),
    });
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.messages[0].status).toBe('failed'));
    const failedId = result.current.messages[0].id;
    await act(async () => result.current.retry(failedId));
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(['u6', 'a6']));
    expect(result.current.errorMessage).toBeNull();
    expect(mocked.postMessage).toHaveBeenCalledWith('c6', QUESTION);
  });
});
