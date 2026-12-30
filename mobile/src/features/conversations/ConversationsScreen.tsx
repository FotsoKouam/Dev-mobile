import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '../../navigation/routes';
import { ConversationsView } from './ConversationsView';
import { useConversations } from './use-conversations';
import { useFolders } from './use-folders';
import { useDeleteConversation } from './use-delete-conversation';
import { useMoveConversation } from './use-move-conversation';

/** Mes conversations : conversations et dossiers réels (API + cache hors ligne). */
export function ConversationsScreen() {
  const router = useRouter();
  const { folders } = useFolders();
  const { conversations, loading, errorMessage, online } = useConversations();
  const { move, error: moveError } = useMoveConversation();
  const { remove, error: deleteError } = useDeleteConversation();

  return (
    <ConversationsView
      conversations={conversations}
      folders={folders}
      online={online}
      loading={loading}
      errorMessage={errorMessage}
      actionError={moveError ?? deleteError}
      onBack={() => router.navigate(routes.chat)}
      onOpenConversation={(id) => router.push(routes.chatConversation(id))}
      onNewConversation={() => router.push(routes.chat)}
      onCreateFolder={() => router.push(routes.newFolder)}
      onOpenFolder={(id) => router.push(routes.folder(id))}
      onMoveConversation={(id, folderId) => void move(id, folderId)}
      onDeleteConversation={(id) => void remove(id)}
    />
  );
}
