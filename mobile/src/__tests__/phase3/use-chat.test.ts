import { act, renderHook, waitFor } from '@testing-library/react-native';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { useChat } from '../../features/chat/use-chat';
import { fr } from '../../i18n/fr';
import { getCachedConversation, saveConversationDetail } from '../../offline/cache';
import { __closeAllForTests, currentDb } from '../../offline/db';
import { listOutbox } from '../../offline/outbox';
import { resetOfflineEngine } from '../../offline/sync';
import { useOfflineSync } from '../../offline/use-offline-sync';
import * as api from '../../services/conversations';
import { ApiError } from '../../services/http';
import type { ChatMessage } from '../../types/chat';

jest.mock('../../services/conversations');
// Les notifications sont testées à part (notifier.test.ts). Ici, le premier envoi chargerait
// expo-notifications de façon synchrone (module lourd), ce qui bloque assez longtemps en CI
// pour faire expirer les waitFor avant la dernière relecture du cache.
jest.mock('../../notifications/notifier', () => ({
  notifyAnswerReady: jest.fn().mockResolvedValue(undefined),
  notifyDocumentsAdded: jest.fn().mockResolvedValue(undefined),
}));
const mocked = jest.mocked(api);

const QUESTION = 'Comment calculer une dérivée ?';
const ANSWER = 'Réponse détaillée sur la dérivée';
const msg = (id: string, role: ChatMessage['role'], content: string): ChatMessage => ({
  id,
  role,
  content,
  createdAt: '2026-12-01T10:00:00.000Z',
  references: [],
  status: 'sent',
});
const setOnline = (isConnected: boolean) => jest.mocked(NetInfo.useNetInfo).mockReturnValue({ isConnected } as never);
/** Écran de chat dans l'espace connecté (le layout monte la synchronisation). */
const useChatInApp = (id?: string) => {
  useOfflineSync();
  return useChat(id);
};

let logSpies: jest.SpyInstance[] = [];
beforeEach(async () => {
  await SecureStore.setItemAsync('userId', 'u1');
  await SecureStore.setItemAsync('accessToken', 'secret-token');
  mocked.listConversations.mockResolvedValue({ items: [], total: 0 });
  logSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => jest.spyOn(console, m));
});
afterEach(() => {
  // Ni la question, ni la réponse, ni le jeton ne doivent apparaître dans les logs.
  for (const spy of logSpies) {
    const output = JSON.stringify(spy.mock.calls);
    expect(output).not.toContain(QUESTION);
    expect(output).not.toContain(ANSWER);
    expect(output).not.toContain('secret-token');
    spy.mockRestore();
  }
});

describe('useChat', () => {
  it('succès : crée la conversation, envoie la question, affiche et met en cache la réponse', async () => {
    mocked.createConversation.mockResolvedValue({ id: 'c1', title: QUESTION, updatedAt: '' });
    mocked.postMessage.mockResolvedValue({
      userMessage: msg('u1', 'user', QUESTION),
      assistantMessage: msg('a1', 'assistant', ANSWER),
    });
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(['u1', 'a1']));
    expect(mocked.postMessage).toHaveBeenCalledWith('c1', QUESTION);
    expect(result.current.conversationId).toBe('c1');
    expect(result.current.title).toBe(QUESTION);
    expect(result.current.errorMessage).toBeNull();
    const { db } = (await currentDb())!;
    expect((await getCachedConversation(db, 'c1'))!.messages).toHaveLength(2);
    expect(await listOutbox(db)).toEqual([]);
  });

  it('charge l’historique d’une conversation existante et le met en cache', async () => {
    mocked.getConversation.mockResolvedValue({
      id: 'c2',
      title: 'Matrices',
      updatedAt: '',
      messages: [msg('u', 'user', 'Q'), msg('a', 'assistant', 'R')],
    });
    const { result } = await renderHook(() => useChat('c2'));
    await waitFor(() => expect(result.current.title).toBe('Matrices'));
    expect(result.current.messages).toHaveLength(2);
    await waitFor(() => expect(result.current.loading).toBe(false));
  });

  it('hors ligne : l’historique en cache s’affiche avec ses références', async () => {
    const { db } = (await currentDb())!;
    await saveConversationDetail(db, {
      id: 'c3',
      title: 'Hors ligne',
      updatedAt: '',
      messages: [
        msg('u', 'user', 'Q'),
        { ...msg('a', 'assistant', 'R'), references: [{ id: 'k', documentName: 'Cours.pdf', page: 2, excerpt: 'Passage' }] },
      ],
    });
    setOnline(false);
    const { result } = await renderHook(() => useChat('c3'));
    await waitFor(() => expect(result.current.messages).toHaveLength(2));
    expect(result.current.title).toBe('Hors ligne');
    expect(result.current.messages[1].references[0]).toMatchObject({ documentName: 'Cours.pdf', page: 2 });
    expect(result.current.loading).toBe(false);
    expect(mocked.getConversation).not.toHaveBeenCalled();
  });

  it('401 au chargement : efface la session et revient à /login (session expirée)', async () => {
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

  it('404 à la création (route absente du serveur) : « indisponible », pas « introuvable »', async () => {
    mocked.createConversation.mockRejectedValue(new ApiError('notFound', 404));
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.errorMessage).toBe(fr.chatUnavailable));
    expect(result.current.messages[0].status).toBe('failed');
  });

  it('retry : renvoie une question « Non envoyé » et affiche la réponse', async () => {
    mocked.createConversation
      .mockRejectedValueOnce(new ApiError('unavailable', 503))
      .mockResolvedValueOnce({ id: 'c6', title: 'T', updatedAt: '' });
    mocked.postMessage.mockResolvedValue({
      userMessage: msg('u6', 'user', QUESTION),
      assistantMessage: msg('a6', 'assistant', ANSWER),
    });
    const { result } = await renderHook(() => useChat());
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.messages[0]?.status).toBe('failed'));
    const failedId = result.current.messages[0].id;
    await act(async () => result.current.retry(failedId));
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(['u6', 'a6']));
    expect(result.current.errorMessage).toBeNull();
    expect(mocked.postMessage).toHaveBeenCalledWith('c6', QUESTION);
  });

  it('hors ligne : n’envoie pas, garde la question « En attente de connexion », l’envoie au retour du réseau', async () => {
    setOnline(false);
    mocked.createConversation.mockResolvedValue({ id: 'c5', title: 'T', updatedAt: '' });
    mocked.postMessage.mockResolvedValue({
      userMessage: msg('u5', 'user', QUESTION),
      assistantMessage: msg('a5', 'assistant', ANSWER),
    });
    const { result, rerender } = await renderHook(() => useChatInApp());
    expect(result.current.online).toBe(false);
    await act(async () => result.current.send(QUESTION));
    await waitFor(() => expect(result.current.messages[0]?.status).toBe('pending'));
    expect(mocked.createConversation).not.toHaveBeenCalled();
    expect(mocked.postMessage).not.toHaveBeenCalled();

    setOnline(true);
    await rerender({});
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(['u5', 'a5']));
    expect(mocked.postMessage).toHaveBeenCalledTimes(1);
  });

  it('la file survit à un redémarrage : questions envoyées une à une, dans l’ordre, au retour du réseau', async () => {
    setOnline(false);
    const first = await renderHook(() => useChatInApp('c7'));
    await act(async () => first.result.current.send('Première question hors ligne'));
    await act(async () => first.result.current.send(QUESTION));
    await waitFor(() => expect(first.result.current.messages).toHaveLength(2));
    await first.unmount();

    // Redémarrage simulé : connexions fermées, état mémoire perdu, base conservée.
    await __closeAllForTests();
    resetOfflineEngine();

    const order: string[] = [];
    let inFlight = 0;
    mocked.getConversation.mockResolvedValue({ id: 'c7', title: 'T', updatedAt: '', messages: [] });
    mocked.postMessage.mockImplementation(async (_id, question) => {
      inFlight += 1;
      expect(inFlight).toBe(1); // jamais deux envois simultanés
      order.push(question);
      inFlight -= 1;
      const n = order.length;
      return { userMessage: msg(`u${n}`, 'user', question), assistantMessage: msg(`a${n}`, 'assistant', ANSWER) };
    });

    const second = await renderHook(() => useChatInApp('c7'));
    await waitFor(() => expect(second.result.current.messages.map((m) => m.status)).toEqual(['pending', 'pending']));
    setOnline(true);
    await second.rerender({});
    await waitFor(() => expect(order).toEqual(['Première question hors ligne', QUESTION]));
    const { db } = (await currentDb())!;
    await waitFor(async () => expect(await listOutbox(db)).toEqual([]));
  });

  it('401 pendant l’envoi de la file : retour à la connexion sans perdre la question', async () => {
    mocked.getConversation.mockResolvedValue({ id: 'c8', title: 'T', updatedAt: '', messages: [] });
    mocked.postMessage.mockRejectedValue(new ApiError('unauthorized', 401));
    const { result } = await renderHook(() => useChat('c8'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.send(QUESTION));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/login', params: { reason: 'expired' } }),
    );
    // La session est effacée mais la file de l'utilisateur reste sur l'appareil.
    await SecureStore.setItemAsync('userId', 'u1');
    const { db } = (await currentDb())!;
    expect((await listOutbox(db)).map((i) => [i.question, i.status])).toEqual([[QUESTION, 'pending']]);
  });
});
