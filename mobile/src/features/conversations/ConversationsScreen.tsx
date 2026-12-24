import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '../../navigation/routes';
import { ConversationsView } from './ConversationsView';
import { useConversations } from './use-conversations';
import { useFolders } from './use-folders';
import { useMoveConversation } from './use-move-conversation';

/** Mes conversations : conversations et dossiers réels (API + cache hors ligne). */
export function ConversationsScreen() {
  const router = useRouter();
  const { folders } = useFolders();
  const { conversations, loading, errorMessage, online } = useConversations();
  const { move, error: moveError } = useMoveConversation();

  return (
    <ConversationsView
      conversations={conversations}
      folders={folders}
      online={online}
      loading={loading}
      errorMessage={errorMessage}
      actionError={moveError}
      onBack={() => router.navigate(routes.chat)}
      onOpenConversation={(id) => router.push(routes.chatConversation(id))}
      onNewConversation={() => router.push(routes.chat)}
      onCreateFolder={() => router.push(routes.newFolder)}
      onOpenFolder={(id) => router.push(routes.folder(id))}
      onMoveConversation={(id, folderId) => void move(id, folderId)}
    />
  );
}
