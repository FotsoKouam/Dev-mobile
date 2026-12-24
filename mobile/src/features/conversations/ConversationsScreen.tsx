import React from 'react';
import { useRouter } from 'expo-router';
import { useFolders } from '../../mocks/folders-store';
import { routes } from '../../navigation/routes';
import { ConversationsView } from './ConversationsView';
import { useConversations } from './use-conversations';

/** Mes conversations : liste réelle (API) ; les dossiers restent simulés (pas d'API côté backend). */
export function ConversationsScreen() {
  const router = useRouter();
  const folders = useFolders();
  const { conversations, loading, errorMessage, online } = useConversations();

  return (
    <ConversationsView
      conversations={conversations}
      folders={folders}
      online={online}
      loading={loading}
      errorMessage={errorMessage}
      onBack={() => router.navigate(routes.chat)}
      onOpenConversation={(id) => router.push(routes.chatConversation(id))}
      onNewConversation={() => router.push(routes.chat)}
      onCreateFolder={() => router.push(routes.newFolder)}
    />
  );
}
