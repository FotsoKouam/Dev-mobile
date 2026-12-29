import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { SettingsScreen } from '../../features/profile/SettingsScreen';
import { logout } from '../../features/profile/logout';
import { fr } from '../../i18n/fr';
import { listCachedConversations, upsertConversations } from '../../offline/cache';
import { currentDb, dbNameFor, userKeyOf } from '../../offline/db';
import { enqueue, listOutbox } from '../../offline/outbox';

const sqlite = SQLite as unknown as { __listFiles: () => string[] };

async function loginAs(id: string) {
  await SecureStore.setItemAsync('userId', id);
  await SecureStore.setItemAsync('userEmail', `${id}@example.test`);
  await SecureStore.setItemAsync('accessToken', `token-${id}`);
}

async function fillCache(question: string) {
  const { db } = (await currentDb())!;
  await upsertConversations(db, [{ id: `c-${question}`, title: question, updatedAt: '2026-12-01' }]);
  await enqueue(db, `c-${question}`, question);
}

describe('déconnexion et cache local', () => {
  it('la déconnexion efface le cache et la file de l’utilisateur, puis la session', async () => {
    await loginAs('alice');
    await fillCache('Question d’Alice');
    expect(sqlite.__listFiles()).toEqual([dbNameFor(userKeyOf('alice'))]);

    await logout();

    expect(sqlite.__listFiles()).toEqual([]);
    expect(await SecureStore.getItemAsync('accessToken')).toBeNull();
    expect(await SecureStore.getItemAsync('userId')).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/login');

    // Reconnexion du même compte : rien ne subsiste.
    await loginAs('alice');
    const { db } = (await currentDb())!;
    expect(await listCachedConversations(db)).toEqual([]);
    expect(await listOutbox(db)).toEqual([]);
  });

  it('deux utilisateurs : la déconnexion de l’un ne touche pas le cache de l’autre, et il n’y a pas de fuite', async () => {
    await loginAs('alice');
    await fillCache('Question d’Alice');
    // Session d'Alice expirée (401) : son cache reste sur l'appareil, mais seulement dans son fichier.
    await SecureStore.deleteItemAsync('userId');

    await loginAs('bob');
    const bob = (await currentDb())!;
    expect(await listCachedConversations(bob.db)).toEqual([]);
    expect(await listOutbox(bob.db)).toEqual([]);
    await fillCache('Question de Bob');

    await logout(); // Bob se déconnecte
    expect(sqlite.__listFiles()).toEqual([dbNameFor(userKeyOf('alice'))]);

    await loginAs('alice');
    const alice = (await currentDb())!;
    expect((await listCachedConversations(alice.db)).map((c) => c.title)).toEqual(['Question d’Alice']);
    expect((await listOutbox(alice.db)).map((i) => i.question)).toEqual(['Question d’Alice']);
  });

  it('le bouton Déconnexion des paramètres vide le cache', async () => {
    await loginAs('alice');
    await fillCache('Question d’Alice');
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('logout'));
    await fireEvent.press(await screen.findByText(fr.logoutConfirm));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(sqlite.__listFiles()).toEqual([]);
  });
});
