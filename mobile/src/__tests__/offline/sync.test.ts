import { renderHook, waitFor } from '@testing-library/react-native';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import { useConversations } from '../../features/conversations/use-conversations';
import { getCachedConversation, listCachedConversations, markOpened, upsertConversations } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import { resetOfflineEngine, syncNow } from '../../offline/sync';
import { useOfflineSync } from '../../offline/use-offline-sync';
import * as api from '../../services/conversations';
import { ApiError } from '../../services/http';
import type { ChatMessage } from '../../types/chat';

jest.mock('../../services/conversations');
const mocked = jest.mocked(api);

const setOnline = (isConnected: boolean) => jest.mocked(NetInfo.useNetInfo).mockReturnValue({ isConnected } as never);
const msg = (id: string, role: ChatMessage['role']): ChatMessage => ({
  id,
  role,
  content: `contenu ${id}`,
  createdAt: '2026-12-01T10:00:00.000Z',
  references: role === 'assistant' ? [{ id: `k-${id}`, documentName: 'Cours.pdf', page: 4, excerpt: 'Extrait' }] : [],
  status: 'sent',
});

beforeEach(async () => {
  resetOfflineEngine();
  await SecureStore.setItemAsync('userId', 'u1');
  mocked.listConversations.mockResolvedValue({
    items: [
      { id: 'c1', title: 'Dérivées', updatedAt: '2026-12-02T10:00:00.000Z' },
      { id: 'c2', title: 'Matrices', updatedAt: '2026-12-01T10:00:00.000Z' },
    ],
    total: 2,
  });
});

describe('synchronisation', () => {
  it('rafraîchit la liste et l’historique des conversations récemment ouvertes uniquement', async () => {
    const { db } = (await currentDb())!;
    await markOpened(db, 'c1');
    mocked.getConversation.mockResolvedValue({
      id: 'c1',
      title: 'Dérivées',
      updatedAt: '2026-12-02T10:00:00.000Z',
      messages: [msg('u1', 'user'), msg('a1', 'assistant')],
    });

    await syncNow();

    expect((await listCachedConversations(db)).map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(mocked.getConversation).toHaveBeenCalledTimes(1);
    expect(mocked.getConversation).toHaveBeenCalledWith('c1');
    const cached = (await getCachedConversation(db, 'c1'))!;
    expect(cached.messages.map((m) => m.id)).toEqual(['u1', 'a1']);
    expect(cached.messages[1].references[0]).toMatchObject({ documentName: 'Cours.pdf', page: 4, excerpt: 'Extrait' });
  });

  it('erreur réseau : le cache existant est conservé', async () => {
    const { db } = (await currentDb())!;
    await upsertConversations(db, [{ id: 'old', title: 'Ancienne', updatedAt: '2026-11-01' }]);
    mocked.listConversations.mockRejectedValue(new ApiError('network'));
    await syncNow();
    expect((await listCachedConversations(db)).map((c) => c.id)).toEqual(['old']);
  });

  it('conversation supprimée côté serveur (404) : oubliée localement', async () => {
    const { db } = (await currentDb())!;
    await markOpened(db, 'gone');
    mocked.getConversation.mockRejectedValue(new ApiError('notFound', 404));
    await syncNow();
    expect(await getCachedConversation(db, 'gone')).toBeNull();
  });

  it('au démarrage puis au retour du réseau, sans appel tant que l’appareil est hors ligne', async () => {
    setOnline(true);
    const { rerender } = await renderHook(() => useOfflineSync());
    await waitFor(() => expect(mocked.listConversations).toHaveBeenCalledTimes(1));

    setOnline(false);
    await rerender({});
    expect(mocked.listConversations).toHaveBeenCalledTimes(1);

    setOnline(true);
    await rerender({});
    await waitFor(() => expect(mocked.listConversations).toHaveBeenCalledTimes(2));
  });
});

describe('affichage hors ligne de la liste', () => {
  it('cache vide hors ligne : liste vide, aucun appel', async () => {
    setOnline(false);
    const { result } = await renderHook(() => useConversations());
    await waitFor(() => expect(result.current.online).toBe(false));
    expect(result.current.conversations).toEqual([]);
    expect(mocked.listConversations).not.toHaveBeenCalled();
  });

  it('cache rempli hors ligne : les conversations synchronisées s’affichent', async () => {
    const { db } = (await currentDb())!;
    await upsertConversations(db, [
      { id: 'c1', title: 'Dérivées', updatedAt: '2026-12-02' },
      { id: 'c2', title: 'Matrices', updatedAt: '2026-12-01' },
    ]);
    setOnline(false);
    const { result } = await renderHook(() => useConversations());
    await waitFor(() => expect(result.current.conversations.map((c) => c.title)).toEqual(['Dérivées', 'Matrices']));
    expect(mocked.listConversations).not.toHaveBeenCalled();
  });
});
