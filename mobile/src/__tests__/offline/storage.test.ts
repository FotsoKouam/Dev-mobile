import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import {
  appendMessages,
  getCachedConversation,
  listCachedConversations,
  markOpened,
  recentlyOpenedIds,
  saveConversationDetail,
  upsertConversations,
} from '../../offline/cache';
import { __closeAllForTests, currentDb, dbNameFor, deleteUserDb, openUserDb, userKeyOf } from '../../offline/db';
import {
  enqueue,
  isLocalConversationKey,
  listOutbox,
  newLocalConversationKey,
  resolveLocalConversation,
  serverIdForLocalKey,
  setOutboxStatus,
} from '../../offline/outbox';
import type { ChatMessage } from '../../types/chat';

const sqlite = SQLite as unknown as { __listFiles: () => string[]; __dumpFile: (n: string) => string };

const message = (id: string, role: ChatMessage['role'], content: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  role,
  content,
  createdAt: `2026-12-0${id.length}T10:00:00.000Z`,
  references: [],
  status: 'sent',
  ...extra,
});

async function loginAs(id: string, email = `${id}@example.test`) {
  await SecureStore.setItemAsync('userId', id);
  await SecureStore.setItemAsync('userEmail', email);
  await SecureStore.setItemAsync('accessToken', `token-of-${id}`);
}

describe('stockage local (SQLite)', () => {
  it('cache vide : aucune conversation, aucun historique, file vide', async () => {
    await loginAs('u1');
    const ctx = await currentDb();
    expect(ctx).not.toBeNull();
    expect(await listCachedConversations(ctx!.db)).toEqual([]);
    expect(await getCachedConversation(ctx!.db, 'c1')).toBeNull();
    expect(await listOutbox(ctx!.db)).toEqual([]);
  });

  it('sans session : pas de base', async () => {
    expect(await currentDb()).toBeNull();
  });

  it('cache rempli : liste, historique et références (extrait limité à 500 caractères)', async () => {
    await loginAs('u1');
    const { db } = (await currentDb())!;
    await upsertConversations(db, [
      { id: 'c1', title: 'Dérivées', updatedAt: '2026-12-01T10:00:00.000Z' },
      { id: 'c2', title: 'Matrices', updatedAt: '2026-12-02T10:00:00.000Z' },
    ]);
    await saveConversationDetail(db, {
      id: 'c1',
      title: 'Dérivées',
      updatedAt: '2026-12-01T10:00:00.000Z',
      messages: [
        message('u1', 'user', 'Question'),
        message('a1', 'assistant', 'Réponse', {
          references: [
            { id: 'k1', documentName: 'Cours.pdf', location: 'Maths', page: 12, excerpt: 'x'.repeat(800) },
            { id: 'k2', documentName: 'TD.pdf', page: 3 },
          ],
        }),
      ],
    });

    expect((await listCachedConversations(db)).map((c) => c.id)).toEqual(['c2', 'c1']);
    const detail = (await getCachedConversation(db, 'c1'))!;
    expect(detail.title).toBe('Dérivées');
    expect(detail.messages.map((m) => m.id)).toEqual(['u1', 'a1']);
    const refs = detail.messages[1].references;
    expect(refs.map((r) => r.documentName)).toEqual(['Cours.pdf', 'TD.pdf']);
    expect(refs[0]).toMatchObject({ location: 'Maths', page: 12 });
    expect(refs[0].excerpt).toHaveLength(500);
    expect(refs[1].excerpt).toBeUndefined();

    await appendMessages(db, 'c1', [message('u22', 'user', 'Suite'), message('a22', 'assistant', 'Réponse 2')]);
    expect((await getCachedConversation(db, 'c1'))!.messages.map((m) => m.id)).toEqual(['u1', 'a1', 'u22', 'a22']);
  });

  it('conversations récemment ouvertes, de la plus récente à la plus ancienne', async () => {
    await loginAs('u1');
    const { db } = (await currentDb())!;
    await upsertConversations(db, [{ id: 'c1', title: 'A', updatedAt: '2026-12-01' }]);
    await markOpened(db, 'c1', 100);
    await markOpened(db, 'c2', 200);
    expect(await recentlyOpenedIds(db, 5)).toEqual(['c2', 'c1']);
    // Une conversation ouverte mais jamais synchronisée n'apparaît pas dans la liste (titre inconnu).
    expect((await listCachedConversations(db)).map((c) => c.id)).toEqual(['c1']);
  });

  it('la file d’attente survit à un redémarrage (connexions fermées puis rouvertes)', async () => {
    await loginAs('u1');
    let { db } = (await currentDb())!;
    const local = newLocalConversationKey();
    expect(isLocalConversationKey(local)).toBe(true);
    await enqueue(db, local, 'Première question');
    await enqueue(db, 'c9', 'Deuxième question');

    await __closeAllForTests(); // l'application est tuée
    ({ db } = (await currentDb())!);

    const items = await listOutbox(db);
    expect(items.map((i) => [i.question, i.status])).toEqual([
      ['Première question', 'pending'],
      ['Deuxième question', 'pending'],
    ]);
    await setOutboxStatus(db, items[0].localId, 'failed');
    await resolveLocalConversation(db, local, 'c10');
    expect(await serverIdForLocalKey(db, local)).toBe('c10');
    expect((await listOutbox(db, ['c10'])).map((i) => [i.question, i.status])).toEqual([['Première question', 'failed']]);
  });

  it('deux utilisateurs sur le même appareil : fichiers distincts, aucune fuite', async () => {
    await loginAs('alice');
    const alice = (await currentDb())!;
    await upsertConversations(alice.db, [{ id: 'ca', title: 'Secret Alice', updatedAt: '2026-12-01' }]);
    await enqueue(alice.db, 'ca', 'Question d’Alice');

    await loginAs('bob');
    const bob = (await currentDb())!;
    expect(bob.userKey).not.toBe(alice.userKey);
    expect(await listCachedConversations(bob.db)).toEqual([]);
    expect(await listOutbox(bob.db)).toEqual([]);
    expect(await getCachedConversation(bob.db, 'ca')).toBeNull();

    // Le nom du fichier ne révèle ni l'identifiant ni l'email.
    expect(sqlite.__listFiles()).toEqual([dbNameFor(alice.userKey), dbNameFor(bob.userKey)]);
    expect(sqlite.__listFiles().join()).not.toMatch(/alice|bob|example/);
  });

  it('aucun jeton dans la base locale', async () => {
    await loginAs('u1');
    const { db, userKey } = (await currentDb())!;
    await upsertConversations(db, [{ id: 'c1', title: 'T', updatedAt: '2026-12-01' }]);
    await enqueue(db, 'c1', 'Question');
    expect(sqlite.__dumpFile(dbNameFor(userKey))).not.toContain('token-of-u1');
  });

  it('suppression de la base d’un utilisateur', async () => {
    const key = userKeyOf('u1');
    const db = await openUserDb(key);
    await enqueue(db, 'c1', 'Question');
    await deleteUserDb(key);
    expect(sqlite.__listFiles()).toEqual([]);
    expect(await listOutbox(await openUserDb(key))).toEqual([]);
  });

  it('les sessions plus anciennes (sans id) utilisent l’email', async () => {
    await SecureStore.setItemAsync('userEmail', 'old@example.test');
    expect((await currentDb())!.userKey).toBe(userKeyOf('old@example.test'));
  });
});
