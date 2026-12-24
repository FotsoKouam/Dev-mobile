import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { useChat } from '../../features/chat/use-chat';
import { ConversationsScreen } from '../../features/conversations/ConversationsScreen';
import { CreateFolderScreen } from '../../features/conversations/CreateFolderScreen';
import { FolderScreen } from '../../features/conversations/FolderScreen';
import { fr } from '../../i18n/fr';
import { listCachedConversations, listCachedFolders, replaceFolders, upsertConversations } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import * as conversationsApi from '../../services/conversations';
import * as foldersApi from '../../services/folders';
import { ApiError } from '../../services/http';
import { FOLDER_COLORS } from '../../theme/campus';
import type { ChatMessage, ConversationSummary, Folder } from '../../types/chat';

jest.mock('../../services/conversations');
jest.mock('../../services/folders');
const convApi = jest.mocked(conversationsApi);
const folderApi = jest.mocked(foldersApi);

const MATHS: Folder = { id: 'f1', name: 'Maths', color: FOLDER_COLORS.green.hex, conversationCount: 1 };
const BAC: Folder = { id: 'f2', name: 'Bac', color: FOLDER_COLORS.orange.hex, conversationCount: 0 };
const C1: ConversationSummary = { id: 'c1', title: 'Dérivées', updatedAt: '2026-12-20T10:00:00.000Z', folderId: 'f1' };
const C2: ConversationSummary = { id: 'c2', title: 'Matrices', updatedAt: '2026-12-19T10:00:00.000Z' };
const C3: ConversationSummary = { id: 'c3', title: 'Intégrales', updatedAt: '2026-12-18T10:00:00.000Z', folderId: 'f1' };

const setOnline = (isConnected: boolean) => jest.mocked(NetInfo.useNetInfo).mockReturnValue({ isConnected } as never);

async function db() {
  const ctx = await currentDb();
  if (!ctx) throw new Error('session absente');
  return ctx.db;
}

async function seedCache() {
  const d = await db();
  await replaceFolders(d, [MATHS, BAC]);
  await upsertConversations(d, [C1, C2]);
}

beforeEach(async () => {
  await SecureStore.setItemAsync('userId', 'u1');
  await SecureStore.setItemAsync('accessToken', 'tok');
  convApi.listConversations.mockResolvedValue({ items: [C1, C2], total: 2 });
  folderApi.listFolders.mockResolvedValue([MATHS, BAC]);
  convApi.moveConversation.mockImplementation(async (id, folderId) => ({
    id,
    title: 'x',
    updatedAt: '',
    ...(folderId ? { folderId } : {}),
  }));
});

describe('Créer un dossier', () => {
  it('refuse un nom vide sans appeler le serveur', async () => {
    await render(<CreateFolderScreen />);
    await fireEvent.press(screen.getByTestId('folder-create'));
    expect(screen.getByText(fr.folderNameRequired)).toBeTruthy();
    expect(folderApi.createFolder).not.toHaveBeenCalled();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('appelle POST /api/folders avec la couleur choisie, met le dossier en cache puis revient', async () => {
    folderApi.createFolder.mockResolvedValue({ id: 'f9', name: 'Révisions Bac', color: '#15803D', conversationCount: 0 });
    await render(<CreateFolderScreen />);
    await fireEvent.changeText(screen.getByTestId('folder-name'), '  Révisions Bac  ');
    await fireEvent.press(screen.getByLabelText(fr.folderColorA11y(fr.folderColorNames.green)));
    await fireEvent.press(screen.getByTestId('folder-create'));

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(folderApi.createFolder).toHaveBeenCalledWith({ name: 'Révisions Bac', color: '#15803D' });
    expect((await listCachedFolders(await db())).map((f) => f.name)).toEqual(['Révisions Bac']);
  });

  it('hors ligne : message clair, aucun appel', async () => {
    setOnline(false);
    await render(<CreateFolderScreen />);
    await fireEvent.changeText(screen.getByTestId('folder-name'), 'Maths');
    await fireEvent.press(screen.getByTestId('folder-create'));
    expect(await screen.findByText(fr.folderCreateOffline)).toBeTruthy();
    expect(folderApi.createFolder).not.toHaveBeenCalled();
  });

  it('erreur serveur : message affiché, on reste sur l’écran', async () => {
    folderApi.createFolder.mockRejectedValue(new ApiError('forbidden', 403));
    await render(<CreateFolderScreen />);
    await fireEvent.changeText(screen.getByTestId('folder-name'), 'Maths');
    await fireEvent.press(screen.getByTestId('folder-create'));
    expect(await screen.findByText(fr.chatForbidden)).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });
});

describe('Mes conversations : dossiers réels', () => {
  it('affiche les dossiers de l’API, l’étiquette du dossier de chaque conversation, et ouvre un dossier', async () => {
    await render(<ConversationsScreen />);
    await screen.findByTestId('folder-card-f1');
    expect(folderApi.listFolders).toHaveBeenCalled();
    // « Maths » : carte de dossier + étiquette sur « Dérivées » ; « Matrices » n'a pas d'étiquette
    await waitFor(() => expect(screen.getAllByText('Maths')).toHaveLength(2));
    expect(screen.getAllByText('Bac')).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('folder-card-f1'));
    expect(router.push).toHaveBeenCalledWith('/conversations/folder/f1');
  });

  it('dossiers disponibles hors ligne depuis le cache', async () => {
    await seedCache();
    setOnline(false);
    await render(<ConversationsScreen />);
    expect(await screen.findByTestId('folder-card-f2')).toBeTruthy();
    expect(folderApi.listFolders).not.toHaveBeenCalled();
  });
});

describe('Écran d’un dossier', () => {
  it('filtre : demande GET /api/conversations?folderId= et ne liste que les conversations du dossier', async () => {
    await seedCache();
    convApi.listConversations.mockResolvedValue({ items: [C1, C3], total: 2 });
    await render(<FolderScreen folderId="f1" />);

    expect(await screen.findByText('Intégrales')).toBeTruthy();
    expect(convApi.listConversations).toHaveBeenCalledWith(1, 50, 'f1');
    expect(screen.getByRole('header', { name: 'Maths' })).toBeTruthy();
    expect(screen.getByText('Dérivées')).toBeTruthy();
    expect(screen.queryByText('Matrices')).toBeNull();
  });

  it('le bouton « + » ouvre une nouvelle conversation rangée dans ce dossier', async () => {
    await seedCache();
    await render(<FolderScreen folderId="f1" />);
    await fireEvent.press(await screen.findByLabelText(fr.folderNewConversation));
    expect(router.push).toHaveBeenCalledWith('/chat?folderId=f1');
  });

  it('ouvre une conversation du dossier', async () => {
    await seedCache();
    convApi.listConversations.mockResolvedValue({ items: [C1], total: 1 });
    await render(<FolderScreen folderId="f1" />);
    await fireEvent.press(await screen.findByText('Dérivées'));
    expect(router.push).toHaveBeenCalledWith('/chat/c1');
  });

  it('404 (dossier d’un autre utilisateur) : « Dossier introuvable » et dossier retiré du cache', async () => {
    await seedCache();
    // Le serveur ne connaît pas ce dossier pour cet utilisateur : absent de GET /api/folders, 404 sur le filtre.
    folderApi.listFolders.mockResolvedValue([BAC]);
    convApi.listConversations.mockRejectedValue(new ApiError('notFound', 404));
    await render(<FolderScreen folderId="f1" />);
    expect(await screen.findByText(fr.folderNotFound)).toBeTruthy();
    const d = await db();
    expect((await listCachedFolders(d)).map((f) => f.id)).toEqual(['f2']);
    expect(await listCachedConversations(d, 'f1')).toEqual([]);
    expect(screen.queryByLabelText(fr.folderNewConversation)).toBeNull();
  });
});

describe('Nouvelle conversation dans un dossier', () => {
  it('la conversation est créée dans le dossier (POST avec folderId) et le compteur augmente', async () => {
    await seedCache();
    const question = 'Comment intégrer par parties ?';
    const msg = (id: string, role: ChatMessage['role']): ChatMessage => ({
      id,
      role,
      content: role === 'user' ? question : 'Réponse',
      createdAt: '2026-12-21T10:00:00.000Z',
      references: [],
      status: 'sent',
    });
    convApi.createConversation.mockResolvedValue({ id: 'c9', title: question, updatedAt: '', folderId: 'f1' });
    convApi.postMessage.mockResolvedValue({ userMessage: msg('m1', 'user'), assistantMessage: msg('m2', 'assistant') });

    const { result } = await renderHook(() => useChat(undefined, 'f1'));
    await act(async () => result.current.send(question));

    await waitFor(() => expect(convApi.postMessage).toHaveBeenCalledWith('c9', question));
    expect(convApi.createConversation).toHaveBeenCalledWith(question, 'f1');
    const d = await db();
    await waitFor(async () => expect((await listCachedConversations(d, 'f1')).map((c) => c.id)).toContain('c9'));
    expect((await listCachedFolders(d)).find((f) => f.id === 'f1')?.conversationCount).toBe(2);
  });
});

describe('Déplacer une conversation', () => {
  it('depuis son menu : vers un dossier, puis « Sans dossier »', async () => {
    await render(<ConversationsScreen />);
    await screen.findByTestId('folder-card-f1');
    await waitFor(() => expect(screen.getAllByText('Bac')).toHaveLength(1));

    await fireEvent.press(screen.getByLabelText(fr.conversationMenu('Matrices')));
    expect(screen.getByText(fr.moveToFolderTitle)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('move-sheet-f2'));

    await waitFor(() => expect(convApi.moveConversation).toHaveBeenCalledWith('c2', 'f2'));
    // Étiquette « Bac » sur « Matrices » (en plus de la carte) et compteur mis à jour.
    await waitFor(() => expect(screen.getAllByText('Bac')).toHaveLength(2));
    const d = await db();
    expect((await listCachedFolders(d)).find((f) => f.id === 'f2')?.conversationCount).toBe(1);

    await fireEvent.press(screen.getByLabelText(fr.conversationMenu('Matrices')));
    await fireEvent.press(screen.getByTestId('move-sheet-__none__'));
    await waitFor(() => expect(convApi.moveConversation).toHaveBeenLastCalledWith('c2', null));
    await waitFor(() => expect(screen.getAllByText('Bac')).toHaveLength(1));
    expect((await listCachedFolders(d)).find((f) => f.id === 'f2')?.conversationCount).toBe(0);
  });

  it('404 (dossier d’un autre utilisateur) : message, la conversation reste où elle était', async () => {
    convApi.moveConversation.mockRejectedValue(new ApiError('notFound', 404));
    await render(<ConversationsScreen />);
    await screen.findByTestId('folder-card-f2');
    await waitFor(() => expect(screen.getByLabelText(fr.conversationMenu('Matrices'))).toBeTruthy());

    await fireEvent.press(screen.getByLabelText(fr.conversationMenu('Matrices')));
    await fireEvent.press(screen.getByTestId('move-sheet-f2'));

    expect(await screen.findByText(fr.folderNotFound)).toBeTruthy();
    const cached = await listCachedConversations(await db());
    expect(cached.find((c) => c.id === 'c2')?.folderId).toBeUndefined();
  });

  it('hors ligne : déplacement refusé avec un message, aucun appel', async () => {
    await seedCache();
    setOnline(false);
    await render(<ConversationsScreen />);
    await fireEvent.press(await screen.findByLabelText(fr.conversationMenu('Matrices')));
    await fireEvent.press(screen.getByTestId('move-sheet-f1'));
    expect(await screen.findByText(fr.moveOffline)).toBeTruthy();
    expect(convApi.moveConversation).not.toHaveBeenCalled();
  });
});

describe('Cache local : montée de version', () => {
  it('une base v1 existante passe en v2 sans perdre les conversations', async () => {
    const SQLite = jest.requireMock('expo-sqlite');
    const { dbNameFor, userKeyOf, __closeAllForTests } = jest.requireActual('../../offline/db');
    const old = await SQLite.openDatabaseAsync(dbNameFor(userKeyOf('u1')));
    await old.execAsync(`
      CREATE TABLE conversations (id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, updated_at TEXT NOT NULL, opened_at INTEGER);
      CREATE TABLE messages (id TEXT PRIMARY KEY NOT NULL, conversation_id TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL, position INTEGER NOT NULL);
      CREATE TABLE message_refs (message_id TEXT NOT NULL, position INTEGER NOT NULL, ref_id TEXT NOT NULL, document_name TEXT NOT NULL, location TEXT, page INTEGER, excerpt TEXT, PRIMARY KEY (message_id, position));
      CREATE TABLE outbox (local_id TEXT PRIMARY KEY NOT NULL, seq INTEGER NOT NULL, conversation_key TEXT NOT NULL, question TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL);
      CREATE TABLE local_conversations (local_key TEXT PRIMARY KEY NOT NULL, server_id TEXT NOT NULL);
      INSERT INTO conversations (id, title, updated_at) VALUES ('old', 'Ancienne', '2026-11-01T00:00:00.000Z');
      PRAGMA user_version = 1;
    `);
    await old.closeAsync();
    await __closeAllForTests();

    const d = await db();
    expect(await listCachedConversations(d)).toEqual([
      { id: 'old', title: 'Ancienne', updatedAt: '2026-11-01T00:00:00.000Z' },
    ]);
    await replaceFolders(d, [MATHS]);
    await upsertConversations(d, [{ id: 'old', title: 'Ancienne', updatedAt: '2026-11-01T00:00:00.000Z', folderId: 'f1' }]);
    expect((await listCachedConversations(d, 'f1')).map((c) => c.id)).toEqual(['old']);
    expect((await d.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version).toBe(2);
  });
});
